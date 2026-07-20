import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PaymentStatus, SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private client: Stripe | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private getClient(): Stripe {
    const secretKey = this.config.get<string>('stripe.secretKey');
    if (!secretKey) {
      throw new BadRequestException('Billing is not configured yet: set STRIPE_SECRET_KEY in the server .env file');
    }
    if (!this.client) this.client = new Stripe(secretKey);
    return this.client;
  }

  // ----------------------------------------------------------------
  // CHECKOUT
  // ----------------------------------------------------------------
  async createCheckoutSession(organizationId: string, userEmail: string, dto: CreateCheckoutSessionDto) {
    const stripe = this.getClient();
    const frontendUrl = this.config.get<string>('frontendUrl');

    let subscription = await this.prisma.subscription.findFirst({ where: { organizationId } });

    let stripeCustomerId = subscription?.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { organizationId },
      });
      stripeCustomerId = customer.id;
    }

    if (!subscription) {
      subscription = await this.prisma.subscription.create({
        data: {
          organizationId,
          plan: SubscriptionPlan.FREE,
          status: SubscriptionStatus.INCOMPLETE,
          stripeCustomerId,
        },
      });
    } else if (subscription.stripeCustomerId !== stripeCustomerId) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { stripeCustomerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: stripeCustomerId,
      line_items: [{ price: dto.priceId, quantity: 1 }],
      success_url: `${frontendUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/billing/cancelled`,
      metadata: { organizationId, plan: dto.plan },
      subscription_data: {
        metadata: { organizationId, plan: dto.plan },
      },
    });

    return { url: session.url };
  }

  async getSubscription(organizationId: string) {
    const subscription = await this.prisma.subscription.findFirst({ where: { organizationId } });
    if (!subscription) {
      return { plan: SubscriptionPlan.FREE, status: null };
    }
    return subscription;
  }

  async cancelSubscription(organizationId: string) {
    const subscription = await this.prisma.subscription.findFirst({ where: { organizationId } });
    if (!subscription?.stripeSubscriptionId) {
      throw new NotFoundException('No active Stripe subscription found for this organization');
    }

    const stripe = this.getClient();
    await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);

    return this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: SubscriptionStatus.CANCELED },
    });
  }

  // ----------------------------------------------------------------
  // WEBHOOK
  // ----------------------------------------------------------------
  verifyWebhookSignature(rawBody: Buffer, signature: string): Stripe.Event {
    const stripe = this.getClient();
    const webhookSecret = this.config.get<string>('stripe.webhookSecret');
    if (!webhookSecret) {
      throw new BadRequestException('STRIPE_WEBHOOK_SECRET is not configured on the server');
    }
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  }

  async handleWebhookEvent(event: Stripe.Event) {
    this.logger.log(`Handling Stripe event: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed':
        await this.onCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case 'invoice.paid':
        await this.onInvoicePaid(event.data.object as Stripe.Invoice);
        break;
      case 'invoice.payment_failed':
        await this.onInvoiceFailed(event.data.object as Stripe.Invoice);
        break;
      case 'customer.subscription.updated':
        await this.onSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await this.onSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      default:
        this.logger.debug(`Unhandled Stripe event type: ${event.type}`);
    }

    return { received: true };
  }

  private async onCheckoutCompleted(session: Stripe.Checkout.Session) {
    const organizationId = session.metadata?.organizationId;
    const plan = session.metadata?.plan as SubscriptionPlan | undefined;
    if (!organizationId) return;

    const subscriptionId =
      typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;

    await this.prisma.$transaction([
      this.prisma.subscription.updateMany({
        where: { organizationId },
        data: {
          plan: plan ?? SubscriptionPlan.STARTER,
          status: SubscriptionStatus.ACTIVE,
          stripeSubscriptionId: subscriptionId,
        },
      }),
      this.prisma.organization.update({
        where: { id: organizationId },
        data: { plan: plan ?? SubscriptionPlan.STARTER },
      }),
    ]);
  }

  private async onInvoicePaid(invoice: Stripe.Invoice) {
    const organizationId = invoice.parent?.subscription_details?.metadata?.organizationId ?? invoice.metadata?.organizationId;
    if (!organizationId) return;

    const subscription = await this.prisma.subscription.findFirst({ where: { organizationId } });

    await this.prisma.payment.create({
      data: {
        organizationId,
        subscriptionId: subscription?.id,
        amount: (invoice.amount_paid ?? 0) / 100,
        currency: (invoice.currency ?? 'usd').toUpperCase(),
        status: PaymentStatus.SUCCEEDED,
        stripePaymentId: invoice.id,
      },
    });
  }

  private async onInvoiceFailed(invoice: Stripe.Invoice) {
    const organizationId = invoice.parent?.subscription_details?.metadata?.organizationId ?? invoice.metadata?.organizationId;
    if (!organizationId) return;

    const subscription = await this.prisma.subscription.findFirst({ where: { organizationId } });

    await Promise.all([
      this.prisma.payment.create({
        data: {
          organizationId,
          subscriptionId: subscription?.id,
          amount: (invoice.amount_due ?? 0) / 100,
          currency: (invoice.currency ?? 'usd').toUpperCase(),
          status: PaymentStatus.FAILED,
          stripePaymentId: invoice.id,
        },
      }),
      subscription
        ? this.prisma.subscription.update({
            where: { id: subscription.id },
            data: { status: SubscriptionStatus.PAST_DUE },
          })
        : Promise.resolve(),
    ]);
  }

  private async onSubscriptionUpdated(stripeSubscription: Stripe.Subscription) {
    const organizationId = stripeSubscription.metadata?.organizationId;
    if (!organizationId) return;

    await this.prisma.subscription.updateMany({
      where: { organizationId },
      data: {
        status: this.mapStripeStatus(stripeSubscription.status),
        currentPeriodEnd: new Date(stripeSubscription.items.data[0].current_period_end * 1000),
      },
    });
  }

  private async onSubscriptionDeleted(stripeSubscription: Stripe.Subscription) {
    const organizationId = stripeSubscription.metadata?.organizationId;
    if (!organizationId) return;

    await this.prisma.$transaction([
      this.prisma.subscription.updateMany({
        where: { organizationId },
        data: { status: SubscriptionStatus.CANCELED },
      }),
      this.prisma.organization.update({
        where: { id: organizationId },
        data: { plan: SubscriptionPlan.FREE },
      }),
    ]);
  }

  private mapStripeStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
    switch (status) {
      case 'active':
        return SubscriptionStatus.ACTIVE;
      case 'trialing':
        return SubscriptionStatus.TRIALING;
      case 'past_due':
        return SubscriptionStatus.PAST_DUE;
      case 'canceled':
      case 'unpaid':
        return SubscriptionStatus.CANCELED;
      default:
        return SubscriptionStatus.INCOMPLETE;
    }
  }
}
import { BadRequestException, Controller, Headers, Post, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Request } from 'express';
import { BillingService } from './billing.service';

@ApiExcludeController() // not meaningful to call from Swagger; Stripe calls this directly
@Controller('billing/webhook')
export class BillingWebhookController {
  constructor(private readonly billingService: BillingService) {}

  @Post()
  async handleWebhook(@Req() req: Request, @Headers('stripe-signature') signature: string) {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }
    // req.rawBody is populated because main.ts enables { rawBody: true } on NestFactory.create
    const rawBody = (req as any).rawBody as Buffer;
    if (!rawBody) {
      throw new BadRequestException(
        'Raw body not available - make sure main.ts calls NestFactory.create(AppModule, { rawBody: true })',
      );
    }

    const event = this.billingService.verifyWebhookSignature(rawBody, signature);
    return this.billingService.handleWebhookEvent(event);
  }
}
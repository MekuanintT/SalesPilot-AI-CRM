import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { CreateEmailTemplateDto, UpdateEmailTemplateDto } from './dto/email-template.dto';
import { CreateCampaignDto, UpdateCampaignDto } from './dto/campaign.dto';
import { SendEmailDto } from './dto/send-email.dto';

@Injectable()
export class EmailsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  // ----------------------------------------------------------------
  // TEMPLATES
  // ----------------------------------------------------------------
  createTemplate(organizationId: string, dto: CreateEmailTemplateDto) {
    return this.prisma.emailTemplate.create({ data: { ...dto, organizationId } });
  }

  listTemplates(organizationId: string) {
    return this.prisma.emailTemplate.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTemplate(organizationId: string, id: string) {
    const template = await this.prisma.emailTemplate.findFirst({ where: { id, organizationId } });
    if (!template) throw new NotFoundException('Email template not found');
    return template;
  }

  async updateTemplate(organizationId: string, id: string, dto: UpdateEmailTemplateDto) {
    await this.getTemplate(organizationId, id);
    return this.prisma.emailTemplate.update({ where: { id }, data: dto });
  }

  async deleteTemplate(organizationId: string, id: string) {
    await this.getTemplate(organizationId, id);
    await this.prisma.emailTemplate.delete({ where: { id } });
    return { success: true };
  }

  // ----------------------------------------------------------------
  // CAMPAIGNS
  // ----------------------------------------------------------------
  createCampaign(organizationId: string, dto: CreateCampaignDto) {
    return this.prisma.emailCampaign.create({ data: { ...dto, organizationId } });
  }

  listCampaigns(organizationId: string) {
    return this.prisma.emailCampaign.findMany({
      where: { organizationId },
      include: { _count: { select: { emails: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCampaign(organizationId: string, id: string) {
    const campaign = await this.prisma.emailCampaign.findFirst({
      where: { id, organizationId },
      include: { emails: { orderBy: { createdAt: 'desc' } } },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }

  async updateCampaign(organizationId: string, id: string, dto: UpdateCampaignDto) {
    await this.getCampaign(organizationId, id);
    return this.prisma.emailCampaign.update({ where: { id }, data: dto });
  }

  async deleteCampaign(organizationId: string, id: string) {
    await this.getCampaign(organizationId, id);
    await this.prisma.emailCampaign.delete({ where: { id } });
    return { success: true };
  }

  // ----------------------------------------------------------------
  // SEND
  // ----------------------------------------------------------------
  async send(organizationId: string, senderId: string, dto: SendEmailDto) {
    let subject = dto.subject;
    let body = dto.body;

    if (dto.templateId) {
      const template = await this.getTemplate(organizationId, dto.templateId);
      subject = subject ?? template.subject;
      body = body ?? template.body;
    }

    if (!subject || !body) {
      throw new BadRequestException('Provide either a templateId or both subject and body');
    }

    subject = this.substituteVariables(subject, dto.variables);
    body = this.substituteVariables(body, dto.variables);

    const email = await this.prisma.email.create({
      data: {
        organizationId,
        senderId,
        templateId: dto.templateId,
        campaignId: dto.campaignId,
        toEmail: dto.toEmail,
        subject,
        body,
        status: EmailStatus.QUEUED,
      },
    });

    const bodyWithTracking = this.injectOpenTrackingPixel(body, email.id);

    try {
      await this.mailService.send(dto.toEmail, subject, bodyWithTracking);
      return this.prisma.email.update({
        where: { id: email.id },
        data: { status: EmailStatus.SENT, sentAt: new Date() },
      });
    } catch (error) {
      await this.prisma.email.update({ where: { id: email.id }, data: { status: EmailStatus.FAILED } });
      throw error;
    }
  }

  private substituteVariables(text: string, variables?: Record<string, string>): string {
    if (!variables) return text;
    return text.replace(/{{\s*(\w+)\s*}}/g, (match, key) => variables[key] ?? match);
  }

  private injectOpenTrackingPixel(html: string, emailId: string): string {
    const backendUrl = this.config.get<string>('backendUrl');
    const pixel = `<img src="${backendUrl}/track/open/${emailId}" width="1" height="1" alt="" style="display:none" />`;
    return `${html}${pixel}`;
  }

  /** Wraps a URL so clicks are tracked before redirecting - use this when building links inside a template body. */
  buildTrackedClickUrl(emailId: string, destinationUrl: string): string {
    const backendUrl = this.config.get<string>('backendUrl');
    return `${backendUrl}/track/click/${emailId}?url=${encodeURIComponent(destinationUrl)}`;
  }

  // ----------------------------------------------------------------
  // LIST / TRACKING
  // ----------------------------------------------------------------
  listEmails(organizationId: string, filters: { campaignId?: string; status?: EmailStatus } = {}) {
    return this.prisma.email.findMany({
      where: {
        organizationId,
        ...(filters.campaignId ? { campaignId: filters.campaignId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getEmail(organizationId: string, id: string) {
    const email = await this.prisma.email.findFirst({ where: { id, organizationId } });
    if (!email) throw new NotFoundException('Email not found');
    return email;
  }

  /** Called by the public tracking pixel endpoint - no auth, no org scoping (email id is the secret). */
  async recordOpen(emailId: string) {
    const email = await this.prisma.email.findUnique({ where: { id: emailId } });
    if (email && !email.openedAt) {
      await this.prisma.email.update({ where: { id: emailId }, data: { openedAt: new Date() } });
    }
  }

  /** Called by the public tracking click-redirect endpoint. Returns the destination URL to redirect to. */
  async recordClick(emailId: string, url: string): Promise<string> {
    const email = await this.prisma.email.findUnique({ where: { id: emailId } });
    if (email && !email.clickedAt) {
      await this.prisma.email.update({ where: { id: emailId }, data: { clickedAt: new Date() } });
    }
    return url;
  }
}

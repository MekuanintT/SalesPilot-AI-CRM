import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT ?? '587', 10),
        secure: false,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined,
      });
    }
  }

  async send(to: string, subject: string, html: string) {
    if (!this.transporter) {
      // No SMTP configured yet — log so local dev can still click the link.
      this.logger.warn(
        `SMTP not configured. Would send email:\nTo: ${to}\nSubject: ${subject}\nBody: ${html}`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'SalesPilot <no-reply@salespilot.ai>',
      to,
      subject,
      html,
    });
  }

  sendVerificationEmail(to: string, link: string) {
    return this.send(
      to,
      'Verify your SalesPilot account',
      `<p>Welcome to SalesPilot! Click the link below to verify your email:</p>
       <p><a href="${link}">${link}</a></p>
       <p>This link expires in 24 hours.</p>`,
    );
  }

  sendPasswordResetEmail(to: string, link: string) {
    return this.send(
      to,
      'Reset your SalesPilot password',
      `<p>We received a request to reset your password. Click below to choose a new one:</p>
       <p><a href="${link}">${link}</a></p>
       <p>If you didn't request this, you can safely ignore this email. This link expires in 1 hour.</p>`,
    );
  }

  sendInviteEmail(to: string, organizationName: string, link: string) {
    return this.send(
      to,
      `You've been invited to join ${organizationName} on SalesPilot`,
      `<p>You've been invited to join <strong>${organizationName}</strong> on SalesPilot CRM.</p>
       <p><a href="${link}">${link}</a></p>
       <p>This invite expires in 7 days.</p>`,
    );
  }
}

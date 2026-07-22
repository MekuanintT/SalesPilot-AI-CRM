export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string; // supports {{firstName}}, {{customerName}}, etc.
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmailTemplateInput {
  name: string;
  subject: string;
  body: string;
}

export interface SentEmail {
  id: string;
  subject: string;
  body: string;
  toEmail: string;
  ccEmail?: string | null;
  status: 'SENT' | 'FAILED' | 'QUEUED';
  templateId?: string | null;
  customerId?: string | null;
  leadId?: string | null;
  dealId?: string | null;
  customer?: { id: string; name: string } | null;
  sentAt: string;
  createdAt: string;
}

export interface SendEmailInput {
  toEmail: string;
  ccEmail?: string;
  subject: string;
  body: string;
  templateId?: string;
  customerId?: string;
  leadId?: string;
  dealId?: string;
}
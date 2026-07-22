import { apiFetch } from '@/lib/api-client';
import type {
  EmailTemplate,
  CreateEmailTemplateInput,
  SentEmail,
  SendEmailInput,
} from '@/lib/types/email';

export function listEmailTemplates(orgId: string) {
  return apiFetch<EmailTemplate[]>(`/organizations/${orgId}/email-templates`);
}

export function createEmailTemplate(orgId: string, input: CreateEmailTemplateInput) {
  return apiFetch<EmailTemplate>(`/organizations/${orgId}/email-templates`, {
    method: 'POST',
    body: input,
  });
}

export function deleteEmailTemplate(orgId: string, templateId: string) {
  return apiFetch<void>(`/organizations/${orgId}/email-templates/${templateId}`, {
    method: 'DELETE',
  });
}

export function listSentEmails(orgId: string) {
  return apiFetch<SentEmail[]>(`/organizations/${orgId}/emails`);
}

export function sendEmail(orgId: string, input: SendEmailInput) {
  return apiFetch<SentEmail>(`/organizations/${orgId}/emails/send`, {
    method: 'POST',
    body: input,
  });
}
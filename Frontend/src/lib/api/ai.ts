import { apiFetch } from '@/lib/api-client';
import type {
  EmailWriterResult,
  ProposalResult,
  SalesCoachResult,
  MeetingSummaryResult,
  ChatResult,
} from '@/lib/types/ai';

export function writeEmail(orgId: string, prompt: string, customerId?: string) {
  return apiFetch<EmailWriterResult>(`/organizations/${orgId}/ai/email-writer`, {
    method: 'POST',
    body: { prompt, customerId },
  });
}

export function generateProposal(orgId: string, dealId?: string, notes?: string) {
  return apiFetch<ProposalResult>(`/organizations/${orgId}/ai/proposal-generator`, {
    method: 'POST',
    body: { dealId, notes },
  });
}

export function salesCoach(orgId: string, question: string, dealId?: string) {
  return apiFetch<SalesCoachResult>(`/organizations/${orgId}/ai/sales-coach`, {
    method: 'POST',
    body: { question, dealId },
  });
}

export function summarizeMeeting(orgId: string, transcript: string) {
  return apiFetch<MeetingSummaryResult>(`/organizations/${orgId}/ai/meeting-summary`, {
    method: 'POST',
    body: { transcript },
  });
}

export function chat(orgId: string, message: string, conversationId?: string) {
  return apiFetch<ChatResult>(`/organizations/${orgId}/ai/chat`, {
    method: 'POST',
    body: { message, conversationId },
  });
}
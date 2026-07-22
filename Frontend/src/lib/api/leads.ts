import { apiFetch } from '@/lib/api-client';
import type { Lead, CreateLeadInput, UpdateLeadInput, LeadBoard, LeadStage } from '@/lib/types/lead';

export function getLeadsBoard(orgId: string) {
  return apiFetch<LeadBoard>(`/organizations/${orgId}/leads/board`);
}

export function createLead(orgId: string, input: CreateLeadInput) {
  return apiFetch<Lead>(`/organizations/${orgId}/leads`, {
    method: 'POST',
    body: input,
  });
}

export function updateLead(orgId: string, leadId: string, input: UpdateLeadInput) {
  return apiFetch<Lead>(`/organizations/${orgId}/leads/${leadId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function updateLeadStage(orgId: string, leadId: string, stage: LeadStage) {
  return apiFetch<Lead>(`/organizations/${orgId}/leads/${leadId}/stage`, {
    method: 'PATCH',
    body: { stage },
  });
}

export function deleteLead(orgId: string, leadId: string) {
  return apiFetch<void>(`/organizations/${orgId}/leads/${leadId}`, {
    method: 'DELETE',
  });
}
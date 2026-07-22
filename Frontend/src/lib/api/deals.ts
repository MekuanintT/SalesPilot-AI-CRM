import { apiFetch } from '@/lib/api-client';
import type { Deal, CreateDealInput, DealBoard } from '@/lib/types/deal';

export function getDealsBoard(orgId: string, pipelineId: string) {
  return apiFetch<DealBoard[]>(
    `/organizations/${orgId}/deals/board?pipelineId=${encodeURIComponent(pipelineId)}`,
  );
}

export function createDeal(orgId: string, input: CreateDealInput) {
  return apiFetch<Deal>(`/organizations/${orgId}/deals`, {
    method: 'POST',
    body: input,
  });
}

export function moveDeal(orgId: string, dealId: string, stageId: string) {
  return apiFetch<Deal>(`/organizations/${orgId}/deals/${dealId}/move`, {
    method: 'PATCH',
    body: { stageId },
  });
}

export function deleteDeal(orgId: string, dealId: string) {
  return apiFetch<void>(`/organizations/${orgId}/deals/${dealId}`, {
    method: 'DELETE',
  });
}

export function listDeals(orgId: string) {
  return apiFetch<Deal[]>(`/organizations/${orgId}/deals`);
}
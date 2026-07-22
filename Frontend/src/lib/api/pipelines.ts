import { apiFetch } from '@/lib/api-client';
import type { Pipeline, CreateStageInput, UpdateStageInput } from '@/lib/types/pipeline';

export function listPipelines(orgId: string) {
  return apiFetch<Pipeline[]>(`/organizations/${orgId}/pipelines`);
}

export function getPipeline(orgId: string, pipelineId: string) {
  return apiFetch<Pipeline>(`/organizations/${orgId}/pipelines/${pipelineId}`);
}

export function createPipeline(orgId: string, name: string) {
  return apiFetch<Pipeline>(`/organizations/${orgId}/pipelines`, {
    method: 'POST',
    body: { name },
  });
}

export function deletePipeline(orgId: string, pipelineId: string) {
  return apiFetch<void>(`/organizations/${orgId}/pipelines/${pipelineId}`, {
    method: 'DELETE',
  });
}

export function createStage(orgId: string, pipelineId: string, input: CreateStageInput) {
  return apiFetch<Stage>(`/organizations/${orgId}/pipelines/${pipelineId}/stages`, {
    method: 'POST',
    body: input,
  });
}

export function updateStage(
  orgId: string,
  pipelineId: string,
  stageId: string,
  input: UpdateStageInput,
) {
  return apiFetch(`/organizations/${orgId}/pipelines/${pipelineId}/stages/${stageId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteStage(orgId: string, pipelineId: string, stageId: string) {
  return apiFetch<void>(`/organizations/${orgId}/pipelines/${pipelineId}/stages/${stageId}`, {
    method: 'DELETE',
  });
}
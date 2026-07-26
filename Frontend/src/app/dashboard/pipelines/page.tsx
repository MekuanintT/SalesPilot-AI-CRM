'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import {
  listPipelines,
  createPipeline,
  deletePipeline,
  createStage,
  deleteStage,
} from '@/lib/api/pipelines';

export default function PipelinesPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [newPipelineName, setNewPipelineName] = useState('');
  const [stageInputs, setStageInputs] = useState<Record<string, string>>({});

  const { data: pipelines, isLoading } = useQuery({
    queryKey: ['pipelines', orgId],
    queryFn: () => listPipelines(orgId!),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['pipelines', orgId] });

  const createPipelineMutation = useMutation({
    mutationFn: (name: string) => createPipeline(orgId!, name),
    onSuccess: () => {
      invalidate();
      setNewPipelineName('');
    },
  });

  const deletePipelineMutation = useMutation({
    mutationFn: (pipelineId: string) => deletePipeline(orgId!, pipelineId),
    onSuccess: invalidate,
  });

  const createStageMutation = useMutation({
    mutationFn: ({ pipelineId, name, order }: { pipelineId: string; name: string; order: number }) =>
      createStage(orgId!, pipelineId, { name, order }),
    onSuccess: invalidate,
  });

  const deleteStageMutation = useMutation({
    mutationFn: ({ pipelineId, stageId }: { pipelineId: string; stageId: string }) =>
      deleteStage(orgId!, pipelineId, stageId),
    onSuccess: invalidate,
  });

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold sm:mb-6 sm:text-2xl">Pipelines</h1>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row">
        <input
          value={newPipelineName}
          onChange={(e) => setNewPipelineName(e.target.value)}
          placeholder="New pipeline name..."
          className="flex-1 rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground sm:py-2"
        />
        <button
          onClick={() => newPipelineName.trim() && createPipelineMutation.mutate(newPipelineName)}
          disabled={createPipelineMutation.isPending}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          Create Pipeline
        </button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading...</p>}

      <div className="space-y-4">
        {pipelines?.map((pipeline) => (
          <div key={pipeline.id} className="rounded-md border border-border bg-card p-3 sm:p-4">
            <div className="mb-3 flex items-start justify-between gap-2">
              <h2 className="min-w-0 font-semibold">
                <span className="break-words">{pipeline.name}</span>
                {pipeline.isDefault && (
                  <span className="ml-2 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                    default
                  </span>
                )}
              </h2>
              <button
                onClick={() => {
                  if (confirm(`Delete pipeline "${pipeline.name}"?`))
                    deletePipelineMutation.mutate(pipeline.id);
                }}
                className="flex-shrink-0 text-muted-foreground hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              {[...pipeline.stages]
                .sort((a, b) => a.order - b.order)
                .map((stage) => (
                  <div
                    key={stage.id}
                    className="flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-sm"
                  >
                    <span>{stage.name}</span>
                    {stage.isWon && <span className="text-xs text-green-600 dark:text-green-400">won</span>}
                    {stage.isLost && <span className="text-xs text-red-600 dark:text-red-400">lost</span>}
                    <button
                      onClick={() =>
                        deleteStageMutation.mutate({ pipelineId: pipeline.id, stageId: stage.id })
                      }
                      className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              {pipeline.stages.length === 0 && (
                <p className="text-sm text-muted-foreground">No stages yet — add one below.</p>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={stageInputs[pipeline.id] ?? ''}
                onChange={(e) =>
                  setStageInputs((prev) => ({ ...prev, [pipeline.id]: e.target.value }))
                }
                placeholder="New stage name..."
                className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground sm:py-1.5"
              />
              <button
                onClick={() => {
                  const name = stageInputs[pipeline.id]?.trim();
                  if (!name) return;
                  createStageMutation.mutate({
                    pipelineId: pipeline.id,
                    name,
                    order: pipeline.stages.length,
                  });
                  setStageInputs((prev) => ({ ...prev, [pipeline.id]: '' }));
                }}
                className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted sm:py-1.5"
              >
                Add Stage
              </button>
            </div>
          </div>
        ))}
        {!isLoading && pipelines?.length === 0 && (
          <p className="text-muted-foreground">No pipelines yet — create one above.</p>
        )}
      </div>
    </div>
  );
}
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
      <h1 className="mb-6 text-2xl font-bold">Pipelines</h1>

      <div className="mb-6 flex gap-2">
        <input
          value={newPipelineName}
          onChange={(e) => setNewPipelineName(e.target.value)}
          placeholder="New pipeline name..."
          className="flex-1 rounded-md border px-3 py-2 text-sm"
        />
        <button
          onClick={() => newPipelineName.trim() && createPipelineMutation.mutate(newPipelineName)}
          disabled={createPipelineMutation.isPending}
          className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create Pipeline
        </button>
      </div>

      {isLoading && <p className="text-gray-400">Loading...</p>}

      <div className="space-y-4">
        {pipelines?.map((pipeline) => (
          <div key={pipeline.id} className="rounded-md border bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">
                {pipeline.name}
                {pipeline.isDefault && (
                  <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    default
                  </span>
                )}
              </h2>
              <button
                onClick={() => {
                  if (confirm(`Delete pipeline "${pipeline.name}"?`))
                    deletePipelineMutation.mutate(pipeline.id);
                }}
                className="text-gray-400 hover:text-red-600"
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
                    className="flex items-center gap-2 rounded-full border bg-gray-50 px-3 py-1 text-sm"
                  >
                    <span>{stage.name}</span>
                    {stage.isWon && <span className="text-xs text-green-600">won</span>}
                    {stage.isLost && <span className="text-xs text-red-600">lost</span>}
                    <button
                      onClick={() =>
                        deleteStageMutation.mutate({ pipelineId: pipeline.id, stageId: stage.id })
                      }
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              {pipeline.stages.length === 0 && (
                <p className="text-sm text-gray-400">No stages yet — add one below.</p>
              )}
            </div>

            <div className="flex gap-2">
              <input
                value={stageInputs[pipeline.id] ?? ''}
                onChange={(e) =>
                  setStageInputs((prev) => ({ ...prev, [pipeline.id]: e.target.value }))
                }
                placeholder="New stage name..."
                className="flex-1 rounded-md border px-3 py-1.5 text-sm"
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
                className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
              >
                Add Stage
              </button>
            </div>
          </div>
        ))}
        {!isLoading && pipelines?.length === 0 && (
          <p className="text-gray-400">No pipelines yet — create one above.</p>
        )}
      </div>
    </div>
  );
}
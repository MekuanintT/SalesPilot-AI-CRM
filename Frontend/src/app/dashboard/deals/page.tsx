'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listPipelines } from '@/lib/api/pipelines';
import { getDealsBoard, createDeal, moveDeal, deleteDeal } from '@/lib/api/deals';
import { Modal } from '@/components/modal';
import { DealForm } from '@/components/deals/deal-form';
import { DealCard } from '@/components/deals/deal-card';

export default function DealsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [pipelineId, setPipelineId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [mobileStageId, setMobileStageId] = useState<string | null>(null);

  const { data: pipelines } = useQuery({
    queryKey: ['pipelines', orgId],
    queryFn: () => listPipelines(orgId!),
    enabled: !!orgId,
  });

  useEffect(() => {
    if (pipelines && pipelines.length > 0 && !pipelineId) {
      setPipelineId(pipelines[0].id);
    }
  }, [pipelines, pipelineId]);

  const currentPipeline = pipelines?.find((p) => p.id === pipelineId);
  const stages = currentPipeline ? [...currentPipeline.stages].sort((a, b) => a.order - b.order) : [];

  // Keep the mobile stage selection valid whenever the pipeline/stages change
  useEffect(() => {
    if (stages.length > 0 && (!mobileStageId || !stages.some((s) => s.id === mobileStageId))) {
      setMobileStageId(stages[0].id);
    }
    if (stages.length === 0) {
      setMobileStageId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pipelineId, stages.length]);

  const { data: board, isLoading } = useQuery({
    queryKey: ['deals-board', orgId, pipelineId],
    queryFn: () => getDealsBoard(orgId!, pipelineId!),
    enabled: !!orgId && !!pipelineId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['deals-board', orgId, pipelineId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createDeal>[1]) => createDeal(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const moveMutation = useMutation({
    mutationFn: ({ dealId, stageId }: { dealId: string; stageId: string }) =>
      moveDeal(orgId!, dealId, stageId),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (dealId: string) => deleteDeal(orgId!, dealId),
    onSuccess: invalidate,
  });

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.setData('text/plain', dealId);
  };

  const handleDrop = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain');
    setDragOverStage(null);
    if (dealId) moveMutation.mutate({ dealId, stageId });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this deal?')) deleteMutation.mutate(id);
  };

  if (pipelines && pipelines.length === 0) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold">Deals</h1>
        <p className="text-muted-foreground">
          You need a pipeline with stages first.{' '}
          <a href="/dashboard/pipelines" className="underline">
            Create one here
          </a>
          .
        </p>
      </div>
    );
  }

  const mobileDeals = mobileStageId
    ? board?.find((entry) => entry.stage.id === mobileStageId)?.deals ?? []
    : [];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold sm:text-2xl">Deals</h1>
          {pipelines && pipelines.length > 1 && (
            <select
              value={pipelineId ?? ''}
              onChange={(e) => setPipelineId(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <button
          onClick={() => setModalOpen(true)}
          disabled={stages.length === 0}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Deal
        </button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading board...</p>}

      {board && stages.length > 0 && (
        <>
          {/* Mobile: stage picker + single-column card list */}
          <div className="sm:hidden">
            <select
              value={mobileStageId ?? ''}
              onChange={(e) => setMobileStageId(e.target.value)}
              className="mb-3 w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground"
            >
              {stages.map((stage) => {
                const count = board.find((entry) => entry.stage.id === stage.id)?.deals.length ?? 0;
                return (
                  <option key={stage.id} value={stage.id}>
                    {stage.name} ({count})
                  </option>
                );
              })}
            </select>

            <div className="space-y-2">
              {mobileDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} onDragStart={handleDragStart} onDelete={handleDelete} />
              ))}
              {mobileDeals.length === 0 && (
                <p className="rounded-md border border-border bg-card py-6 text-center text-xs text-muted-foreground">
                  No deals in this stage
                </p>
              )}
            </div>

            {/* Quick stage-move for touch, since drag-and-drop isn't practical on mobile */}
            {mobileDeals.length > 0 && stages.length > 1 && (
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Tap a deal, then use its menu to move it between stages.
              </p>
            )}
          </div>

          {/* Desktop: board (wraps into multiple rows instead of horizontal scroll) */}
          <div className="hidden grid-cols-2 gap-4 pb-4 sm:grid md:grid-cols-3 lg:grid-cols-4">
            {stages.map((stage) => {
              const deals = board.find((entry) => entry.stage.id === stage.id)?.deals ?? [];
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(stage.id);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => handleDrop(e, stage.id)}
                  className={`rounded-md border border-border bg-muted p-3 ${
                    dragOverStage === stage.id ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{stage.name}</h3>
                    <span className="text-xs text-muted-foreground">{deals.length}</span>
                  </div>
                  <div className="space-y-2">
                    {deals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} onDragStart={handleDragStart} onDelete={handleDelete} />
                    ))}
                    {deals.length === 0 && (
                      <p className="py-4 text-center text-xs text-muted-foreground/60">No deals</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Deal">
        {orgId && pipelineId && (
          <DealForm
            orgId={orgId}
            stages={stages}
            onSubmit={(data) =>
              createMutation.mutate({ ...data, pipelineId, currency: 'USD' })
            }
            submitting={createMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { getLeadsBoard, createLead, updateLeadStage, deleteLead } from '@/lib/api/leads';
import { LEAD_STAGES, type LeadStage } from '@/lib/types/lead';
import { Modal } from '@/components/modal';
import { LeadForm } from '@/components/leads/lead-form';
import { LeadCard } from '@/components/leads/lead-card';

const stageLabels: Record<LeadStage, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};

export default function LeadsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [mobileStage, setMobileStage] = useState<LeadStage>(LEAD_STAGES[0]);

  const { data: board, isLoading } = useQuery({
    queryKey: ['leads-board', orgId],
    queryFn: () => getLeadsBoard(orgId!),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['leads-board', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createLead>[1]) => createLead(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const stageMutation = useMutation({
    mutationFn: ({ leadId, stage }: { leadId: string; stage: LeadStage }) =>
      updateLeadStage(orgId!, leadId, stage),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (leadId: string) => deleteLead(orgId!, leadId),
    onSuccess: invalidate,
  });

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
  };

  const handleDrop = (e: React.DragEvent, stage: LeadStage) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    setDragOverStage(null);
    if (leadId) {
      stageMutation.mutate({ leadId, stage });
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this lead?')) deleteMutation.mutate(id);
  };

  const mobileLeads = board?.[mobileStage] ?? [];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Leads</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Lead
        </button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading board...</p>}

      {board && (
        <>
          {/* Mobile: stage picker + single-column card list */}
          <div className="sm:hidden">
            <select
              value={mobileStage}
              onChange={(e) => setMobileStage(e.target.value as LeadStage)}
              className="mb-3 w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground"
            >
              {LEAD_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stageLabels[stage]} ({(board[stage] ?? []).length})
                </option>
              ))}
            </select>

            <div className="space-y-2">
              {mobileLeads.map((lead) => (
                <div key={lead.id} className="rounded-md border border-border bg-card p-3">
                  <LeadCard lead={lead} onDragStart={handleDragStart} onDelete={handleDelete} />
                  <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
                    <span className="text-xs text-muted-foreground">Move to:</span>
                    <select
                      value={lead.stage}
                      onChange={(e) =>
                        stageMutation.mutate({ leadId: lead.id, stage: e.target.value as LeadStage })
                      }
                      className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
                    >
                      {LEAD_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stageLabels[stage]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
              {mobileLeads.length === 0 && (
                <p className="rounded-md border border-border bg-card py-6 text-center text-xs text-muted-foreground">
                  No leads in this stage
                </p>
              )}
            </div>
          </div>

          {/* Desktop: board (wraps into multiple rows instead of horizontal scroll) */}
          <div className="hidden grid-cols-2 gap-4 pb-4 sm:grid md:grid-cols-3">
            {LEAD_STAGES.map((stage) => {
              const leads = board[stage] ?? [];
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(stage);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => handleDrop(e, stage)}
                  className={`rounded-md border border-border bg-muted p-3 ${
                    dragOverStage === stage ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{stageLabels[stage]}</h3>
                    <span className="text-xs text-muted-foreground">{leads.length}</span>
                  </div>
                  <div className="space-y-2">
                    {leads.map((lead) => (
                      <LeadCard key={lead.id} lead={lead} onDragStart={handleDragStart} onDelete={handleDelete} />
                    ))}
                    {leads.length === 0 && (
                      <p className="py-4 text-center text-xs text-muted-foreground/60">No leads</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Lead">
        {orgId && (
          <LeadForm orgId={orgId} onSubmit={(data) => createMutation.mutate(data)} submitting={createMutation.isPending} />
        )}
      </Modal>
    </div>
  );
}
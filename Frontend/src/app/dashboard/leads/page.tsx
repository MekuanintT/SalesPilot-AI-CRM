'use client';

import { useState } from 'react';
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

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Leads</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          New Lead
        </button>
      </div>

      {isLoading && <p className="text-gray-400">Loading board...</p>}

      {board && (
        <div className="flex gap-4 overflow-x-auto pb-4">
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
                className={`w-64 flex-shrink-0 rounded-md border bg-gray-50 p-3 ${
                  dragOverStage === stage ? 'ring-2 ring-black' : ''
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-700">{stageLabels[stage]}</h3>
                  <span className="text-xs text-gray-400">{leads.length}</span>
                </div>
                <div className="space-y-2">
                  {leads.map((lead) => (
                    <LeadCard
                      key={lead.id}
                      lead={lead}
                      onDragStart={handleDragStart}
                      onDelete={(id) => {
                        if (confirm('Delete this lead?')) deleteMutation.mutate(id);
                      }}
                    />
                  ))}
                  {leads.length === 0 && (
                    <p className="py-4 text-center text-xs text-gray-300">No leads</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Lead">
        {orgId && (
          <LeadForm orgId={orgId} onSubmit={(data) => createMutation.mutate(data)} submitting={createMutation.isPending} />
        )}
      </Modal>
    </div>
  );
}
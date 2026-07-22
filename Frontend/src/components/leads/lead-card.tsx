'use client';

import { Trash2 } from 'lucide-react';
import type { Lead } from '@/lib/types/lead';

const priorityColor: Record<string, string> = {
  LOW: 'bg-muted text-muted-foreground',
  MEDIUM: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  HIGH: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
};

export function LeadCard({
  lead,
  onDragStart,
  onDelete,
}: {
  lead: Lead;
  onDragStart: (e: React.DragEvent, leadId: string) => void;
  onDelete: (leadId: string) => void;
}) {
  const name = lead.contact
    ? `${lead.contact.firstName} ${lead.contact.lastName || ''}`.trim()
    : lead.company?.name || 'Untitled Lead';

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, lead.id)}
      className="cursor-grab space-y-2 rounded-md border border-border bg-card p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{name}</p>
        <button onClick={() => onDelete(lead.id)} className="text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {lead.company && lead.contact && (
        <p className="text-xs text-muted-foreground">{lead.company.name}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          {lead.dealValue ? `$${Number(lead.dealValue).toLocaleString()}` : '—'}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${priorityColor[lead.priority]}`}>
          {lead.priority}
        </span>
      </div>
    </div>
  );
}
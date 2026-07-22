'use client';

import { Trash2 } from 'lucide-react';
import type { Lead } from '@/lib/types/lead';

const priorityColor: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-red-100 text-red-700',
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
      className="cursor-grab space-y-2 rounded-md border bg-white p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{name}</p>
        <button onClick={() => onDelete(lead.id)} className="text-gray-300 hover:text-red-600">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {lead.company && lead.contact && (
        <p className="text-xs text-gray-500">{lead.company.name}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-700">
          {lead.dealValue ? `$${Number(lead.dealValue).toLocaleString()}` : '—'}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${priorityColor[lead.priority]}`}>
          {lead.priority}
        </span>
      </div>
    </div>
  );
}
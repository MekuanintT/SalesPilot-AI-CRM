'use client';

import { Trash2 } from 'lucide-react';
import type { Deal } from '@/lib/types/deal';

export function DealCard({
  deal,
  onDragStart,
  onDelete,
}: {
  deal: Deal;
  onDragStart: (e: React.DragEvent, dealId: string) => void;
  onDelete: (dealId: string) => void;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, deal.id)}
      className="cursor-grab space-y-2 rounded-md border border-border bg-card p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{deal.title}</p>
        <button onClick={() => onDelete(deal.id)} className="text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {deal.customer && <p className="text-xs text-muted-foreground">{deal.customer.name}</p>}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          {deal.currency} {Number(deal.value).toLocaleString()}
        </span>
        {deal.probability != null && (
          <span className="text-xs text-muted-foreground">{deal.probability}%</span>
        )}
      </div>
    </div>
  );
}
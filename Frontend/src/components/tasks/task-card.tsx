'use client';

import { Trash2, Calendar } from 'lucide-react';
import type { Task } from '@/lib/types/task';

const priorityColor: Record<Task['priority'], string> = {
  LOW: 'text-muted-foreground bg-muted',
  MEDIUM: 'text-blue-700 bg-blue-100 dark:text-blue-300 dark:bg-blue-950',
  HIGH: 'text-orange-700 bg-orange-100 dark:text-orange-300 dark:bg-orange-950',
  URGENT: 'text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-950',
};

export function TaskCard({
  task,
  onDragStart,
  onDelete,
}: {
  task: Task;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onDelete: (taskId: string) => void;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      className="cursor-grab space-y-2 rounded-md border border-border bg-card p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{task.title}</p>
        <button onClick={() => onDelete(task.id)} className="text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {task.deal && <p className="text-xs text-muted-foreground">{task.deal.title}</p>}
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityColor[task.priority]}`}>
          {task.priority}
        </span>
        {task.dueDate && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}
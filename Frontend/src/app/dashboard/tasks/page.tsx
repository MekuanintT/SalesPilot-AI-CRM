'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listTasks, createTask, updateTaskStatus, deleteTask } from '@/lib/api/tasks';
import { Modal } from '@/components/modal';
import { TaskForm } from '@/components/tasks/task-form';
import { TaskCard } from '@/components/tasks/task-card';
import type { Task } from '@/lib/types/task';

const columns: { status: Task['status']; label: string }[] = [
  { status: 'TODO', label: 'To Do' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'DONE', label: 'Done' },
];

export default function TasksPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [dragOverStatus, setDragOverStatus] = useState<Task['status'] | null>(null);
  const [mobileStatus, setMobileStatus] = useState<Task['status']>(columns[0].status);

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks', orgId],
    queryFn: () => listTasks(orgId!),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['tasks', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createTask>[1]) => createTask(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: Task['status'] }) =>
      updateTaskStatus(orgId!, taskId, status),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => deleteTask(orgId!, taskId),
    onSuccess: invalidate,
  });

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDrop = (e: React.DragEvent, status: Task['status']) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    setDragOverStatus(null);
    if (taskId) statusMutation.mutate({ taskId, status });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this task?')) deleteMutation.mutate(id);
  };

  const mobileTasks = tasks ? tasks.filter((t) => t.status === mobileStatus) : [];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Tasks</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading tasks...</p>}

      {tasks && (
        <>
          {/* Mobile: status picker + single-column card list */}
          <div className="sm:hidden">
            <select
              value={mobileStatus}
              onChange={(e) => setMobileStatus(e.target.value as Task['status'])}
              className="mb-3 w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground"
            >
              {columns.map((col) => {
                const count = tasks.filter((t) => t.status === col.status).length;
                return (
                  <option key={col.status} value={col.status}>
                    {col.label} ({count})
                  </option>
                );
              })}
            </select>

            <div className="space-y-2">
              {mobileTasks.map((task) => (
                <div key={task.id} className="rounded-md border border-border bg-card p-3">
                  <TaskCard task={task} onDragStart={handleDragStart} onDelete={handleDelete} />
                  <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
                    <span className="text-xs text-muted-foreground">Move to:</span>
                    <select
                      value={task.status}
                      onChange={(e) =>
                        statusMutation.mutate({ taskId: task.id, status: e.target.value as Task['status'] })
                      }
                      className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
                    >
                      {columns.map((col) => (
                        <option key={col.status} value={col.status}>
                          {col.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
              {mobileTasks.length === 0 && (
                <p className="rounded-md border border-border bg-card py-6 text-center text-xs text-muted-foreground">
                  No tasks in this column
                </p>
              )}
            </div>
          </div>

          {/* Desktop: board */}
          <div className="hidden grid-cols-3 gap-4 pb-4 sm:grid">
            {columns.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.status);
              return (
                <div
                  key={col.status}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStatus(col.status);
                  }}
                  onDragLeave={() => setDragOverStatus(null)}
                  onDrop={(e) => handleDrop(e, col.status)}
                  className={`rounded-md border border-border bg-muted p-3 ${
                    dragOverStatus === col.status ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{col.label}</h3>
                    <span className="text-xs text-muted-foreground">{colTasks.length}</span>
                  </div>
                  <div className="space-y-2">
                    {colTasks.map((task) => (
                      <TaskCard key={task.id} task={task} onDragStart={handleDragStart} onDelete={handleDelete} />
                    ))}
                    {colTasks.length === 0 && (
                      <p className="py-4 text-center text-xs text-muted-foreground/60">No tasks</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Task">
        <TaskForm onSubmit={(data) => createMutation.mutate(data)} submitting={createMutation.isPending} />
      </Modal>
    </div>
  );
}
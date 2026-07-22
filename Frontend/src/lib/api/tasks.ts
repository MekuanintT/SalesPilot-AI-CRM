import { apiFetch } from '@/lib/api-client';
import type { Task, CreateTaskInput } from '@/lib/types/task';

export function listTasks(orgId: string) {
  return apiFetch<Task[]>(`/organizations/${orgId}/tasks`);
}

export function createTask(orgId: string, input: CreateTaskInput) {
  return apiFetch<Task>(`/organizations/${orgId}/tasks`, {
    method: 'POST',
    body: input,
  });
}

export function updateTaskStatus(orgId: string, taskId: string, status: Task['status']) {
  return apiFetch<Task>(`/organizations/${orgId}/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function deleteTask(orgId: string, taskId: string) {
  return apiFetch<void>(`/organizations/${orgId}/tasks/${taskId}`, {
    method: 'DELETE',
  });
}
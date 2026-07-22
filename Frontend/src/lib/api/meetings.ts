import { apiFetch } from '@/lib/api-client';
import type { Meeting, CreateMeetingInput } from '@/lib/types/meeting';

export function listMeetings(orgId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  return apiFetch<Meeting[]>(`/organizations/${orgId}/meetings${qs ? `?${qs}` : ''}`);
}

export function createMeeting(orgId: string, input: CreateMeetingInput) {
  return apiFetch<Meeting>(`/organizations/${orgId}/meetings`, {
    method: 'POST',
    body: input,
  });
}

export function deleteMeeting(orgId: string, meetingId: string) {
  return apiFetch<void>(`/organizations/${orgId}/meetings/${meetingId}`, {
    method: 'DELETE',
  });
}
'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Clock, MapPin, Trash2 } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listMeetings, createMeeting, deleteMeeting } from '@/lib/api/meetings';
import { Modal } from '@/components/modal';
import { MeetingForm } from '@/components/meetings/meeting-form';
import type { Meeting } from '@/lib/types/meeting';

function groupByDate(meetings: Meeting[]) {
  const groups = new Map<string, Meeting[]>();
  for (const m of meetings) {
    const dateKey = new Date(m.startTime).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    if (!groups.has(dateKey)) groups.set(dateKey, []);
    groups.get(dateKey)!.push(m);
  }
  return groups;
}

export default function MeetingsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const { data: meetings, isLoading } = useQuery({
    queryKey: ['meetings', orgId],
    queryFn: () => listMeetings(orgId!),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['meetings', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createMeeting>[1]) => createMeeting(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (meetingId: string) => deleteMeeting(orgId!, meetingId),
    onSuccess: invalidate,
  });

  const sorted = meetings
    ? [...meetings].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    : [];
  const grouped = groupByDate(sorted);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Meetings</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Meeting
        </button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading meetings...</p>}

      {!isLoading && sorted.length === 0 && (
        <p className="text-muted-foreground">No meetings scheduled yet.</p>
      )}

      <div className="space-y-6">
        {Array.from(grouped.entries()).map(([dateLabel, dayMeetings]) => (
          <div key={dateLabel}>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{dateLabel}</h2>
            <div className="space-y-2">
              {dayMeetings.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-2 rounded-md border border-border bg-card p-3 sm:p-4">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{m.title}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                        {new Date(m.startTime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                        {' – '}
                        {new Date(m.endTime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {m.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                          {m.location}
                        </span>
                      )}
                      {m.customer && <span>· {m.customer.name}</span>}
                    </div>
                    {m.attendees.length > 0 && (
                      <p className="text-xs text-muted-foreground">{m.attendees.join(', ')}</p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (confirm('Cancel this meeting?')) deleteMutation.mutate(m.id);
                    }}
                    className="flex-shrink-0 text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Meeting">
        {orgId && (
          <MeetingForm
            orgId={orgId}
            onSubmit={(data) => createMutation.mutate(data)}
            submitting={createMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { listCustomers } from '@/lib/api/customers';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  location: z.string().optional(),
  attendees: z.string().optional(),
  customerId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function MeetingForm({
  orgId,
  onSubmit,
  submitting,
}: {
  orgId: string;
  onSubmit: (data: {
    title: string;
    startTime: string;
    endTime: string;
    location?: string;
    attendees?: string[];
    customerId?: string;
  }) => void;
  submitting: boolean;
}) {
  const { data: customers } = useQuery({
    queryKey: ['customers', orgId, undefined],
    queryFn: () => listCustomers(orgId),
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const submit = (data: FormData) => {
    onSubmit({
      title: data.title,
      startTime: new Date(`${data.date}T${data.startTime}`).toISOString(),
      endTime: new Date(`${data.date}T${data.endTime}`).toISOString(),
      location: data.location || undefined,
      attendees: data.attendees
        ? data.attendees.split(',').map((a) => a.trim()).filter(Boolean)
        : undefined,
      customerId: data.customerId || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Title</label>
        <input
          {...register('title')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
        {errors.title && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.title.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Date</label>
        <input
          type="date"
          {...register('date')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        />
        {errors.date && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.date.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Start time</label>
          <input
            type="time"
            {...register('startTime')}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
          />
          {errors.startTime && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.startTime.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">End time</label>
          <input
            type="time"
            {...register('endTime')}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
          />
          {errors.endTime && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.endTime.message}</p>}
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Location / video link</label>
        <input
          {...register('location')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
          placeholder="https://meet.google.com/..."
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Attendees (comma-separated emails)</label>
        <input
          {...register('attendees')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
          placeholder="jane@acme.com, bob@acme.com"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Customer</label>
        <select
          {...register('customerId')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        >
          <option value="">— None —</option>
          {customers?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {submitting ? 'Scheduling...' : 'Schedule Meeting'}
      </button>
    </form>
  );
}
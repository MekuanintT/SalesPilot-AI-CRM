'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { listCustomers } from '@/lib/api/customers';
import type { Stage } from '@/lib/types/pipeline';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  stageId: z.string().min(1, 'Stage is required'),
  value: z.string().min(1, 'Value is required'),
  customerId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function DealForm({
  orgId,
  stages,
  defaultStageId,
  onSubmit,
  submitting,
}: {
  orgId: string;
  stages: Stage[];
  defaultStageId?: string;
  onSubmit: (data: { title: string; stageId: string; value: number; customerId?: string }) => void;
  submitting: boolean;
}) {
  const { data: customers } = useQuery({
    queryKey: ['customers', orgId, undefined],
    queryFn: () => listCustomers(orgId),
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { stageId: defaultStageId ?? stages[0]?.id ?? '' },
  });

  const submit = (data: FormData) => {
    onSubmit({
      title: data.title,
      stageId: data.stageId,
      value: Number(data.value),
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
        <label className="mb-1 block text-sm font-medium">Value ($)</label>
        <input
          type="number"
          {...register('value')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
        {errors.value && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.value.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Stage</label>
        <select
          {...register('stageId')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        >
          {[...stages].sort((a, b) => a.order - b.order).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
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
        {submitting ? 'Creating...' : 'Create Deal'}
      </button>
    </form>
  );
}
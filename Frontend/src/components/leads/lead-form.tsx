'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { listCompanies } from '@/lib/api/companies';
import { listContacts } from '@/lib/api/contacts';
import { LEAD_PRIORITIES } from '@/lib/types/lead';

const schema = z.object({
  contactId: z.string().optional(),
  companyId: z.string().optional(),
  dealValue: z.string().optional(),
  source: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
});

type FormData = z.infer<typeof schema>;

export function LeadForm({
  orgId,
  onSubmit,
  submitting,
}: {
  orgId: string;
  onSubmit: (data: {
    contactId?: string;
    companyId?: string;
    dealValue?: number;
    source?: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  }) => void;
  submitting: boolean;
}) {
  const { data: companies } = useQuery({
    queryKey: ['companies', orgId, undefined],
    queryFn: () => listCompanies(orgId),
  });
  const { data: contacts } = useQuery({
    queryKey: ['contacts', orgId, undefined],
    queryFn: () => listContacts(orgId),
  });

  const { register, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM' },
  });

  const submit = (data: FormData) => {
    onSubmit({
      contactId: data.contactId || undefined,
      companyId: data.companyId || undefined,
      dealValue: data.dealValue ? Number(data.dealValue) : undefined,
      source: data.source || undefined,
      priority: data.priority,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Contact</label>
        <select
          {...register('contactId')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        >
          <option value="">— None —</option>
          {contacts?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName || ''}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Company</label>
        <select
          {...register('companyId')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        >
          <option value="">— None —</option>
          {companies?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Deal value ($)</label>
        <input
          type="number"
          {...register('dealValue')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Source</label>
        <input
          {...register('source')}
          placeholder="Website"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Priority</label>
        <select
          {...register('priority')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        >
          {LEAD_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {submitting ? 'Creating...' : 'Create Lead'}
      </button>
    </form>
  );
}
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import type { Customer } from '@/lib/types/customer';
import { listCompanies } from '@/lib/api/companies';
import { listContacts } from '@/lib/api/contacts';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  tags: z.string().optional(), // comma-separated in the UI
  contactId: z.string().optional(),
  companyId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function CustomerForm({
  orgId,
  initial,
  onSubmit,
  submitting,
}: {
  orgId: string;
  initial?: Customer;
  onSubmit: (data: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    tags?: string[];
    contactId?: string;
    companyId?: string;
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

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      address: initial?.address ?? '',
      tags: initial?.tags?.join(', ') ?? '',
      contactId: initial?.contactId ?? '',
      companyId: initial?.companyId ?? '',
    },
  });

  const submit = (data: FormData) => {
    onSubmit({
      name: data.name,
      email: data.email || undefined,
      phone: data.phone || undefined,
      address: data.address || undefined,
      tags: data.tags
        ? data.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : undefined,
      contactId: data.contactId || undefined,
      companyId: data.companyId || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Name</label>
        <input
          {...register('name')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
        {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input
          type="email"
          {...register('email')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
        {errors.email && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Phone</label>
        <input
          {...register('phone')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Address</label>
        <input
          {...register('address')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Tags (comma-separated)</label>
        <input
          {...register('tags')}
          placeholder="vip, renewal-q3"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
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
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {submitting ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
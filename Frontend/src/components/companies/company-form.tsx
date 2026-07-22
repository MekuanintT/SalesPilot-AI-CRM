'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Company } from '@/lib/types/company';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  domain: z.string().optional(),
  industry: z.string().optional(),
  size: z.string().optional(),
  address: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function CompanyForm({
  initial,
  onSubmit,
  submitting,
}: {
  initial?: Company;
  onSubmit: (data: FormData) => void;
  submitting: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      domain: initial?.domain ?? '',
      industry: initial?.industry ?? '',
      size: initial?.size ?? '',
      address: initial?.address ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Name</label>
        <input
          {...register('name')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        />
        {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Domain</label>
        <input
          {...register('domain')}
          placeholder="acme.com"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Industry</label>
        <input
          {...register('industry')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Size</label>
        <input
          {...register('size')}
          placeholder="51-200 employees"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Address</label>
        <input
          {...register('address')}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
        />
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
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import type { Contact } from '@/lib/types/contact';
import { listCompanies } from '@/lib/api/companies';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  title: z.string().optional(),
  companyId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function ContactForm({
  orgId,
  initial,
  onSubmit,
  submitting,
}: {
  orgId: string;
  initial?: Contact;
  onSubmit: (data: FormData) => void;
  submitting: boolean;
}) {
  const { data: companies } = useQuery({
    queryKey: ['companies', orgId, undefined],
    queryFn: () => listCompanies(orgId),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: initial?.firstName ?? '',
      lastName: initial?.lastName ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      title: initial?.title ?? '',
      companyId: initial?.companyId ?? '',
    },
  });

  const submit = (data: FormData) => {
    onSubmit({ ...data, email: data.email || undefined, companyId: data.companyId || undefined });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium">First name</label>
          <input {...register('firstName')} className="w-full rounded-md border px-3 py-2" />
          {errors.firstName && <p className="mt-1 text-sm text-red-600">{errors.firstName.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Last name</label>
          <input {...register('lastName')} className="w-full rounded-md border px-3 py-2" />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input type="email" {...register('email')} className="w-full rounded-md border px-3 py-2" />
        {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Phone</label>
        <input {...register('phone')} className="w-full rounded-md border px-3 py-2" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Title</label>
        <input {...register('title')} placeholder="VP of Sales" className="w-full rounded-md border px-3 py-2" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Company</label>
        <select {...register('companyId')} className="w-full rounded-md border px-3 py-2">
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
        className="w-full rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {submitting ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { listCustomers } from '@/lib/api/customers';
import type { EmailTemplate } from '@/lib/types/email';

const schema = z.object({
  toEmail: z.string().email('Must be a valid email'),
  ccEmail: z.string().email('Must be a valid email').optional().or(z.literal('')),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
  customerId: z.string().optional(),
  templateId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

function fillTemplate(text: string, customerName?: string) {
  return text.replace(/{{\s*customerName\s*}}/gi, customerName || '');
}

export function SendEmailForm({
  orgId,
  templates,
  onSubmit,
  submitting,
}: {
  orgId: string;
  templates: EmailTemplate[];
  onSubmit: (data: {
    toEmail: string;
    ccEmail?: string;
    subject: string;
    body: string;
    customerId?: string;
    templateId?: string;
  }) => void;
  submitting: boolean;
}) {
  const { data: customers } = useQuery({
    queryKey: ['customers', orgId, undefined],
    queryFn: () => listCustomers(orgId),
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { subject: '', body: '' },
  });

  const templateId = watch('templateId');
  const customerId = watch('customerId');

  useEffect(() => {
    if (!templateId) return;
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    const customerName = customers?.find((c) => c.id === customerId)?.name;
    setValue('subject', fillTemplate(tpl.subject, customerName));
    setValue('body', fillTemplate(tpl.body, customerName));
  }, [templateId, customerId, templates, customers, setValue]);

  const submit = (data: FormData) => {
    onSubmit({
      toEmail: data.toEmail,
      ccEmail: data.ccEmail || undefined,
      subject: data.subject,
      body: data.body,
      customerId: data.customerId || undefined,
      templateId: data.templateId || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Template (optional)</label>
        <select {...register('templateId')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground">
          <option value="">— Blank —</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Customer (fills {'{{customerName}}'})</label>
        <select {...register('customerId')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground">
          <option value="">— None —</option>
          {customers?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">To (email address)</label>
        <input {...register('toEmail')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground" placeholder="jane@acme.com" />
        {errors.toEmail && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.toEmail.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Cc (optional)</label>
        <input {...register('ccEmail')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground" placeholder="bob@acme.com" />
        {errors.ccEmail && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.ccEmail.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Subject</label>
        <input {...register('subject')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground" />
        {errors.subject && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.subject.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Body</label>
        <textarea {...register('body')} rows={8} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground" />
        {errors.body && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.body.message}</p>}
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {submitting ? 'Sending...' : 'Send Email'}
      </button>
    </form>
  );
}
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
});

type FormData = z.infer<typeof schema>;

export function TemplateForm({
  onSubmit,
  submitting,
}: {
  onSubmit: (data: FormData) => void;
  submitting: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Template name</label>
        <input {...register('name')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground" placeholder="Follow-up after demo" />
        {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Subject</label>
        <input {...register('subject')} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground" placeholder="Great chatting, {{customerName}}!" />
        {errors.subject && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.subject.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Body</label>
        <textarea {...register('body')} rows={8} className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground" placeholder="Hi {{customerName}}, ..." />
        {errors.body && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.body.message}</p>}
      </div>
      <p className="text-xs text-muted-foreground">Use {'{{customerName}}'} as a placeholder — it fills in automatically when sending.</p>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {submitting ? 'Saving...' : 'Save Template'}
      </button>
    </form>
  );
}
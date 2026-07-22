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
        <label className="mb-1 block text-sm font-medium">Template name</label>
        <input {...register('name')} className="w-full rounded-md border px-3 py-2" placeholder="Follow-up after demo" />
        {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Subject</label>
        <input {...register('subject')} className="w-full rounded-md border px-3 py-2" placeholder="Great chatting, {{customerName}}!" />
        {errors.subject && <p className="mt-1 text-sm text-red-600">{errors.subject.message}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Body</label>
        <textarea {...register('body')} rows={8} className="w-full rounded-md border px-3 py-2" placeholder="Hi {{customerName}}, ..." />
        {errors.body && <p className="mt-1 text-sm text-red-600">{errors.body.message}</p>}
      </div>
      <p className="text-xs text-gray-400">Use {'{{customerName}}'} as a placeholder — it fills in automatically when sending.</p>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {submitting ? 'Saving...' : 'Save Template'}
      </button>
    </form>
  );
}
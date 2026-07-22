'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Send, Trash2, FileText } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import {
  listEmailTemplates,
  createEmailTemplate,
  deleteEmailTemplate,
  listSentEmails,
  sendEmail,
} from '@/lib/api/emails';
import { Modal } from '@/components/modal';
import { SendEmailForm } from '@/components/emails/send-email-form';
import { TemplateForm } from '@/components/emails/template-form';

export default function EmailsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'sent' | 'templates'>('sent');
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const { data: templates } = useQuery({
    queryKey: ['email-templates', orgId],
    queryFn: () => listEmailTemplates(orgId!),
    enabled: !!orgId,
  });

  const { data: sentEmails, isLoading } = useQuery({
    queryKey: ['emails', orgId],
    queryFn: () => listSentEmails(orgId!),
    enabled: !!orgId,
  });

  const sendMutation = useMutation({
    mutationFn: (input: Parameters<typeof sendEmail>[1]) => {
      console.log('SEND EMAIL - request payload:', input);
      return sendEmail(orgId!, input);
    },
    onSuccess: (data) => {
      console.log('SEND EMAIL - success:', data);
      queryClient.invalidateQueries({ queryKey: ['emails', orgId] });
      setSendModalOpen(false);
    },
    onError: (error) => {
      console.error('SEND EMAIL - error:', error);
      alert(error instanceof Error ? error.message : 'Failed to send email');
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: (input: Parameters<typeof createEmailTemplate>[1]) => createEmailTemplate(orgId!, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates', orgId] });
      setTemplateModalOpen(false);
    },
    onError: (error) => {
      console.error('CREATE TEMPLATE - error:', error);
      alert(error instanceof Error ? error.message : 'Failed to save template');
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (templateId: string) => deleteEmailTemplate(orgId!, templateId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates', orgId] }),
  });

  const sorted = sentEmails
    ? [...sentEmails].sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
    : [];

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">Emails</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setTemplateModalOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted sm:flex-none sm:py-2"
          >
            <FileText className="h-4 w-4" />
            New Template
          </button>
          <button
            onClick={() => setSendModalOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:flex-none sm:py-2"
          >
            <Send className="h-4 w-4" />
            Send Email
          </button>
        </div>
      </div>

      <div className="mb-4 flex gap-4 border-b border-border">
        <button
          onClick={() => setTab('sent')}
          className={`pb-2 text-sm font-medium ${tab === 'sent' ? 'border-b-2 border-primary text-foreground' : 'text-muted-foreground'}`}
        >
          Sent
        </button>
        <button
          onClick={() => setTab('templates')}
          className={`pb-2 text-sm font-medium ${tab === 'templates' ? 'border-b-2 border-primary text-foreground' : 'text-muted-foreground'}`}
        >
          Templates
        </button>
      </div>

      {tab === 'sent' && (
        <div className="space-y-2">
          {isLoading && <p className="text-muted-foreground">Loading emails...</p>}
          {!isLoading && sorted.length === 0 && <p className="text-muted-foreground">No emails sent yet.</p>}
          {sorted.map((email) => (
            <div key={email.id} className="rounded-md border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-foreground">{email.subject}</p>
                <span
                  className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    email.status === 'SENT'
                      ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400'
                      : email.status === 'FAILED'
                      ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {email.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">To: {email.toEmail}</p>
              {email.customer && <p className="text-xs text-muted-foreground">{email.customer.name}</p>}
              <p className="mt-2 text-xs text-muted-foreground">
                {new Date(email.sentAt).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'templates' && (
        <div className="space-y-2">
          {templates && templates.length === 0 && <p className="text-muted-foreground">No templates yet.</p>}
          {templates?.map((t) => (
            <div key={t.id} className="flex items-start justify-between gap-2 rounded-md border border-border bg-card p-4">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{t.name}</p>
                <p className="truncate text-sm text-muted-foreground">{t.subject}</p>
              </div>
              <button
                onClick={() => {
                  if (confirm('Delete this template?')) deleteTemplateMutation.mutate(t.id);
                }}
                className="flex-shrink-0 text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={sendModalOpen} onClose={() => setSendModalOpen(false)} title="Send Email">
        {orgId && (
          <SendEmailForm
            orgId={orgId}
            templates={templates ?? []}
            onSubmit={(data) => sendMutation.mutate(data)}
            submitting={sendMutation.isPending}
          />
        )}
      </Modal>

      <Modal open={templateModalOpen} onClose={() => setTemplateModalOpen(false)} title="New Template">
        <TemplateForm
          onSubmit={(data) => createTemplateMutation.mutate(data)}
          submitting={createTemplateMutation.isPending}
        />
      </Modal>
    </div>
  );
}
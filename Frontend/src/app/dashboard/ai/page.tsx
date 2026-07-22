'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Sparkles, Send } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listCustomers } from '@/lib/api/customers';
import { listDeals } from '@/lib/api/deals';
import { writeEmail, generateProposal, salesCoach, summarizeMeeting, chat } from '@/lib/api/ai';
import { ResultBox } from '@/components/ai/result-box';
import type { ChatMessage } from '@/lib/types/ai';

const tabs = [
  { key: 'email', label: 'Email Writer' },
  { key: 'proposal', label: 'Proposal Generator' },
  { key: 'coach', label: 'Sales Coach' },
  { key: 'summary', label: 'Meeting Summary' },
  { key: 'chat', label: 'Chat' },
] as const;

type TabKey = (typeof tabs)[number]['key'];

export default function AiToolsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const [activeTab, setActiveTab] = useState<TabKey>('email');

  const { data: customers } = useQuery({
    queryKey: ['customers', orgId, undefined],
    queryFn: () => listCustomers(orgId!),
    enabled: !!orgId,
  });

  const { data: deals } = useQuery({
    queryKey: ['deals-list', orgId],
    queryFn: () => listDeals(orgId!),
    enabled: !!orgId,
  });

  return (
    <div className="px-3 py-4 sm:px-0 sm:py-0">
      <h1 className="mb-3 flex items-center gap-2 text-lg font-bold sm:mb-6 sm:text-2xl">
        <Sparkles className="h-5 w-5 flex-shrink-0 sm:h-6 sm:w-6" />
        AI Tools
      </h1>

      {/* Mobile: native select for tab switching */}
      <select
        value={activeTab}
        onChange={(e) => setActiveTab(e.target.value as TabKey)}
        className="mb-4 w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground sm:hidden"
      >
        {tabs.map((tab) => (
          <option key={tab.key} value={tab.key}>
            {tab.label}
          </option>
        ))}
      </select>

      {/* Tablet/Desktop: underline tabs */}
      <div className="mb-6 hidden gap-1 overflow-x-auto border-b border-border sm:flex">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${
              activeTab === tab.key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {orgId && activeTab === 'email' && <EmailWriterTab orgId={orgId} customers={customers} />}
      {orgId && activeTab === 'proposal' && <ProposalTab orgId={orgId} deals={deals} />}
      {orgId && activeTab === 'coach' && <SalesCoachTab orgId={orgId} deals={deals} />}
      {orgId && activeTab === 'summary' && <MeetingSummaryTab orgId={orgId} />}
      {orgId && activeTab === 'chat' && <ChatTab orgId={orgId} />}
    </div>
  );
}

// ---------------- Email Writer ----------------
function EmailWriterTab({ orgId, customers }: { orgId: string; customers?: { id: string; name: string }[] }) {
  const [prompt, setPrompt] = useState('');
  const [customerId, setCustomerId] = useState('');

  const mutation = useMutation({
    mutationFn: () => writeEmail(orgId, prompt, customerId || undefined),
  });

  return (
    <div className="w-full max-w-full space-y-4 sm:max-w-2xl">
      <div>
        <label className="mb-1 block text-sm font-medium">What should the email be about?</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          placeholder="Write a follow-up email after a demo call, they seemed interested in the analytics feature"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Customer (optional, adds context)</label>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground sm:py-2"
        >
          <option value="">— None —</option>
          {customers?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <button
        onClick={() => prompt.trim() && mutation.mutate()}
        disabled={mutation.isPending || !prompt.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto sm:justify-start sm:py-2"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Writing...' : 'Generate Email'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.email} />}
      {mutation.isError && <p className="text-sm text-red-600 dark:text-red-400">Something went wrong. Try again.</p>}
    </div>
  );
}

// ---------------- Proposal Generator ----------------
function ProposalTab({ orgId, deals }: { orgId: string; deals?: { id: string; title: string }[] }) {
  const [dealId, setDealId] = useState('');
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: () => generateProposal(orgId, dealId || undefined, notes || undefined),
  });

  return (
    <div className="w-full max-w-full space-y-4 sm:max-w-2xl">
      <div>
        <label className="mb-1 block text-sm font-medium">Deal (optional, pulls value/stage as context)</label>
        <select
          value={dealId}
          onChange={(e) => setDealId(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground sm:py-2"
        >
          <option value="">— None —</option>
          {deals?.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="Focus on the onboarding timeline, they need to launch by Q3."
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto sm:justify-start sm:py-2"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Generating...' : 'Generate Proposal'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.proposal} />}
      {mutation.isError && <p className="text-sm text-red-600 dark:text-red-400">Something went wrong. Try again.</p>}
    </div>
  );
}

// ---------------- Sales Coach ----------------
function SalesCoachTab({ orgId, deals }: { orgId: string; deals?: { id: string; title: string }[] }) {
  const [question, setQuestion] = useState('');
  const [dealId, setDealId] = useState('');

  const mutation = useMutation({
    mutationFn: () => salesCoach(orgId, question, dealId || undefined),
  });

  return (
    <div className="w-full max-w-full space-y-4 sm:max-w-2xl">
      <div>
        <label className="mb-1 block text-sm font-medium">Deal (optional, pulls notes/activity as context)</label>
        <select
          value={dealId}
          onChange={(e) => setDealId(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground sm:py-2"
        >
          <option value="">— None —</option>
          {deals?.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Your question</label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={4}
          placeholder="How can I close this deal before end of quarter?"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <button
        onClick={() => question.trim() && mutation.mutate()}
        disabled={mutation.isPending || !question.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto sm:justify-start sm:py-2"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Thinking...' : 'Get Advice'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.advice} />}
      {mutation.isError && <p className="text-sm text-red-600 dark:text-red-400">Something went wrong. Try again.</p>}
    </div>
  );
}

// ---------------- Meeting Summary ----------------
function MeetingSummaryTab({ orgId }: { orgId: string }) {
  const [transcript, setTranscript] = useState('');

  const mutation = useMutation({
    mutationFn: () => summarizeMeeting(orgId, transcript),
  });

  return (
    <div className="w-full max-w-full space-y-4 sm:max-w-2xl">
      <div>
        <label className="mb-1 block text-sm font-medium">Paste the call transcript</label>
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={6}
          placeholder="Rep: Thanks for joining... Customer: Sure, so our main concern is..."
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <button
        onClick={() => transcript.trim() && mutation.mutate()}
        disabled={mutation.isPending || !transcript.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto sm:justify-start sm:py-2"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Summarizing...' : 'Summarize'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.summary} />}
      {mutation.isError && <p className="text-sm text-red-600 dark:text-red-400">Something went wrong. Try again.</p>}
    </div>
  );
}

// ---------------- Chat ----------------
function ChatTab({ orgId }: { orgId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();

  const mutation = useMutation({
    mutationFn: (message: string) => chat(orgId, message, conversationId),
    onSuccess: (data, message) => {
      setConversationId(data.conversationId);
      setMessages((prev) => [...prev, { role: 'user', content: message }, { role: 'assistant', content: data.reply }]);
      setInput('');
    },
  });

  const send = () => {
    if (input.trim()) mutation.mutate(input);
  };

  return (
    <div className="w-full max-w-full space-y-3 sm:max-w-2xl sm:space-y-4">
      <div className="min-h-[240px] space-y-3 rounded-md border border-border bg-muted p-3 sm:min-h-[200px] sm:p-4">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Ask about your CRM data, e.g. &quot;How many customers do we have?&quot;
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'text-right' : ''}>
            <span
              className={`inline-block max-w-[90%] rounded-md px-3 py-2 text-left text-sm sm:max-w-[85%] ${
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card'
              }`}
            >
              {m.content}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send();
          }}
          placeholder="Type a question..."
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground sm:py-2"
        />
        <button
          onClick={send}
          disabled={mutation.isPending || !input.trim()}
          className="flex-shrink-0 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:py-2"
        >
          Send
        </button>
      </div>
    </div>
  );
}
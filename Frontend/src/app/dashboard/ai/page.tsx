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
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-bold">
        <Sparkles className="h-6 w-6" />
        AI Tools
      </h1>

      <div className="mb-6 flex gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              activeTab === tab.key
                ? 'border-black text-black'
                : 'border-transparent text-gray-400 hover:text-gray-600'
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
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">What should the email be about?</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Write a follow-up email after a demo call, they seemed interested in the analytics feature"
          className="w-full rounded-md border px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Customer (optional, adds context)</label>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-md border px-3 py-2 text-sm">
          <option value="">— None —</option>
          {customers?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <button
        onClick={() => prompt.trim() && mutation.mutate()}
        disabled={mutation.isPending || !prompt.trim()}
        className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Writing...' : 'Generate Email'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.email} />}
      {mutation.isError && <p className="text-sm text-red-600">Something went wrong. Try again.</p>}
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
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Deal (optional, pulls value/stage as context)</label>
        <select value={dealId} onChange={(e) => setDealId(e.target.value)} className="w-full rounded-md border px-3 py-2 text-sm">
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
          rows={3}
          placeholder="Focus on the onboarding timeline, they need to launch by Q3."
          className="w-full rounded-md border px-3 py-2 text-sm"
        />
      </div>
      <button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Generating...' : 'Generate Proposal'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.proposal} />}
      {mutation.isError && <p className="text-sm text-red-600">Something went wrong. Try again.</p>}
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
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Deal (optional, pulls notes/activity as context)</label>
        <select value={dealId} onChange={(e) => setDealId(e.target.value)} className="w-full rounded-md border px-3 py-2 text-sm">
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
          rows={3}
          placeholder="How can I close this deal before end of quarter?"
          className="w-full rounded-md border px-3 py-2 text-sm"
        />
      </div>
      <button
        onClick={() => question.trim() && mutation.mutate()}
        disabled={mutation.isPending || !question.trim()}
        className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Thinking...' : 'Get Advice'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.advice} />}
      {mutation.isError && <p className="text-sm text-red-600">Something went wrong. Try again.</p>}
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
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Paste the call transcript</label>
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={8}
          placeholder="Rep: Thanks for joining... Customer: Sure, so our main concern is..."
          className="w-full rounded-md border px-3 py-2 text-sm"
        />
      </div>
      <button
        onClick={() => transcript.trim() && mutation.mutate()}
        disabled={mutation.isPending || !transcript.trim()}
        className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {mutation.isPending ? 'Summarizing...' : 'Summarize'}
      </button>
      {mutation.data && <ResultBox content={mutation.data.summary} />}
      {mutation.isError && <p className="text-sm text-red-600">Something went wrong. Try again.</p>}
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

  return (
    <div className="max-w-2xl space-y-4">
      <div className="min-h-[200px] space-y-3 rounded-md border bg-gray-50 p-4">
        {messages.length === 0 && (
          <p className="text-sm text-gray-400">
            Ask about your CRM data, e.g. "How many customers do we have?"
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'text-right' : ''}>
            <span
              className={`inline-block max-w-[85%] rounded-md px-3 py-2 text-left text-sm ${
                m.role === 'user' ? 'bg-black text-white' : 'bg-white border'
              }`}
            >
              {m.content}
            </span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && input.trim()) mutation.mutate(input);
          }}
          placeholder="Type a question..."
          className="flex-1 rounded-md border px-3 py-2 text-sm"
        />
        <button
          onClick={() => input.trim() && mutation.mutate(input)}
          disabled={mutation.isPending || !input.trim()}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
}
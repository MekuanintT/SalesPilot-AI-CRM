'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Trash2, CreditCard } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { useAuthStore } from '@/lib/store/auth-store';
import {
  getOrganization, updateOrganization, listMembers, updateMemberRole, removeMember,
  listInvites, createInvite, revokeInvite,
} from '@/lib/api/organizations';
import { getSubscription, createCheckoutSession, cancelSubscription } from '@/lib/api/billing';
import type { Member } from '@/lib/types/organization';

const tabs = ['General', 'Members', 'Billing'] as const;
type Tab = (typeof tabs)[number];

const roles: Member['role'][] = ['OWNER', 'ADMIN', 'MANAGER', 'SALES', 'VIEWER'];

export default function SettingsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const [tab, setTab] = useState<Tab>('General');

  if (!orgId) return null;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Settings</h1>
      <div className="mb-6 flex gap-1 border-b">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t ? 'border-black text-black' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'General' && <GeneralTab orgId={orgId} />}
      {tab === 'Members' && <MembersTab orgId={orgId} />}
      {tab === 'Billing' && <BillingTab orgId={orgId} />}
    </div>
  );
}

// ---------------- General ----------------
function GeneralTab({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const { data: org, isLoading } = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => getOrganization(orgId),
    onSuccess: (data) => setName(data.name),
  } as any);

  const mutation = useMutation({
    mutationFn: (newName: string) => updateOrganization(orgId, newName),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['organization', orgId] }),
  });

  if (isLoading) return <p className="text-sm text-gray-400">Loading...</p>;

  return (
    <div className="max-w-md space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Organization name</label>
        <input
          value={name || org?.name || ''}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border px-3 py-2"
        />
      </div>
      <p className="text-xs text-gray-400">Slug: {org?.slug} · Plan: {org?.plan}</p>
      <button
        onClick={() => name.trim() && mutation.mutate(name)}
        disabled={mutation.isPending}
        className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {mutation.isPending ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );
}

// ---------------- Members ----------------
function MembersTab({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Member['role']>('SALES');

  const { data: members, isLoading } = useQuery({
    queryKey: ['members', orgId],
    queryFn: () => listMembers(orgId),
  });

  const { data: invites } = useQuery({
    queryKey: ['invites', orgId],
    queryFn: () => listInvites(orgId),
  });

  const invalidateMembers = () => queryClient.invalidateQueries({ queryKey: ['members', orgId] });
  const invalidateInvites = () => queryClient.invalidateQueries({ queryKey: ['invites', orgId] });

  const roleMutation = useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: Member['role'] }) =>
      updateMemberRole(orgId, memberId, role),
    onSuccess: invalidateMembers,
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: string) => removeMember(orgId, memberId),
    onSuccess: invalidateMembers,
  });

  const inviteMutation = useMutation({
    mutationFn: () => createInvite(orgId, inviteEmail, inviteRole),
    onSuccess: () => {
      invalidateInvites();
      setInviteEmail('');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (inviteId: string) => revokeInvite(orgId, inviteId),
    onSuccess: invalidateInvites,
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Invite a member</h2>
        <div className="flex gap-2">
          <input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="jane@acme.com"
            className="flex-1 rounded-md border px-3 py-2 text-sm"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as Member['role'])}
            className="rounded-md border px-3 py-2 text-sm"
          >
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            onClick={() => inviteEmail.trim() && inviteMutation.mutate()}
            disabled={inviteMutation.isPending}
            className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            Invite
          </button>
        </div>
        {invites && invites.length > 0 && (
          <div className="mt-3 space-y-1">
            {invites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-md border bg-gray-50 px-3 py-2 text-sm">
                <span>{inv.email} · <span className="text-gray-400">{inv.role} · pending</span></span>
                <button onClick={() => revokeMutation.mutate(inv.id)} className="text-gray-400 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Members</h2>
        {isLoading && <p className="text-sm text-gray-400">Loading...</p>}
        <div className="space-y-2">
          {members?.map((m) => (
            <div key={m.memberId} className="flex items-center justify-between rounded-md border bg-white p-3">
              <div>
                <p className="text-sm font-medium">
                  {m.user.firstName ? `${m.user.firstName} ${m.user.lastName ?? ''}` : m.user.email}
                </p>
                <p className="text-xs text-gray-500">{m.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={m.role}
                  onChange={(e) => roleMutation.mutate({ memberId: m.memberId, role: e.target.value as Member['role'] })}
                  disabled={m.user.id === currentUserId}
                  className="rounded-md border px-2 py-1 text-sm disabled:opacity-50"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {m.user.id !== currentUserId && (
                  <button
                    onClick={() => {
                      if (confirm('Remove this member?')) removeMutation.mutate(m.memberId);
                    }}
                    className="text-gray-300 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------- Billing ----------------
function BillingTab({ orgId }: { orgId: string }) {
  const [priceId, setPriceId] = useState('');
  const [plan, setPlan] = useState<'STARTER' | 'PRO' | 'ENTERPRISE'>('STARTER');

  const { data: subscription, isLoading } = useQuery({
    queryKey: ['subscription', orgId],
    queryFn: () => getSubscription(orgId),
  });

  const checkoutMutation = useMutation({
    mutationFn: () => createCheckoutSession(orgId, priceId, plan),
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelSubscription(orgId),
  });

  if (isLoading) return <p className="text-sm text-gray-400">Loading...</p>;

  return (
    <div className="max-w-md space-y-6">
      <div className="rounded-md border bg-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <CreditCard className="h-4 w-4" />
          <p className="text-sm font-semibold">Current plan: {subscription?.plan ?? 'FREE'}</p>
        </div>
        {subscription?.status && <p className="text-sm text-gray-500">Status: {subscription.status}</p>}
        {subscription?.currentPeriodEnd && (
          <p className="text-xs text-gray-400">
            Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
          </p>
        )}
        {subscription?.status === 'ACTIVE' && (
          <button
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
            className="mt-3 rounded-md border px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {cancelMutation.isPending ? 'Cancelling...' : 'Cancel subscription'}
          </button>
        )}
      </div>

      <div className="rounded-md border bg-white p-4">
        <p className="mb-3 text-sm font-semibold">Upgrade plan</p>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Plan</label>
            <select value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)} className="w-full rounded-md border px-3 py-2 text-sm">
              <option value="STARTER">Starter</option>
              <option value="PRO">Pro</option>
              <option value="ENTERPRISE">Enterprise</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Stripe Price ID</label>
            <input
              value={priceId}
              onChange={(e) => setPriceId(e.target.value)}
              placeholder="price_1AbCdEfGhIjKlMnOpQrStUv"
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-gray-400">Create a Price for this plan in your Stripe test dashboard first.</p>
          </div>
          <button
            onClick={() => priceId.trim() && checkoutMutation.mutate()}
            disabled={checkoutMutation.isPending || !priceId.trim()}
            className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {checkoutMutation.isPending ? 'Redirecting...' : 'Upgrade via Stripe Checkout'}
          </button>
        </div>
      </div>
    </div>
  );
}
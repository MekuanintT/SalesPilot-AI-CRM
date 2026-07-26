'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Trash2, CreditCard } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { useAuthStore } from '@/lib/store/auth-store';
import {
  getOrganization, updateOrganization, listMembers, updateMemberRole, removeMember,
  listInvites, createInvite, revokeInvite,
} from '@/lib/api/organizations';
import { getSubscription, createSubscriptionIntent, cancelSubscription } from '@/lib/api/billing';
import { CheckoutForm } from '@/components/billing/checkout-form';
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
      <h1 className="mb-4 text-xl font-bold text-foreground sm:mb-6 sm:text-2xl">Settings</h1>
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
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

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  return (
    <div className="max-w-md space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Organization name</label>
        <input
          value={name || org?.name || ''}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-foreground sm:py-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">Slug: {org?.slug} · Plan: {org?.plan}</p>
      <button
        onClick={() => name.trim() && mutation.mutate(name)}
        disabled={mutation.isPending}
        className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto sm:py-2"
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
        <h2 className="mb-3 text-sm font-semibold text-foreground">Invite a member</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="jane@acme.com"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground sm:py-2"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as Member['role'])}
            className="rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground sm:py-2"
          >
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            onClick={() => inviteEmail.trim() && inviteMutation.mutate()}
            disabled={inviteMutation.isPending}
            className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:justify-start sm:py-2"
          >
            <UserPlus className="h-4 w-4" />
            Invite
          </button>
        </div>
        {invites && invites.length > 0 && (
          <div className="mt-3 space-y-1">
            {invites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm">
                <span className="min-w-0 truncate text-foreground">
                  {inv.email} · <span className="text-muted-foreground">{inv.role} · pending</span>
                </span>
                <button onClick={() => revokeMutation.mutate(inv.id)} className="flex-shrink-0 text-muted-foreground hover:text-red-600 dark:hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Members</h2>
        {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        <div className="space-y-2">
          {members?.map((m) => (
            <div key={m.memberId} className="flex flex-col gap-2 rounded-md border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {m.user.firstName ? `${m.user.firstName} ${m.user.lastName ?? ''}` : m.user.email}
                </p>
                <p className="truncate text-xs text-muted-foreground">{m.user.email}</p>
              </div>
              <div className="flex flex-shrink-0 items-center gap-2">
                <select
                  value={m.role}
                  onChange={(e) => roleMutation.mutate({ memberId: m.memberId, role: e.target.value as Member['role'] })}
                  disabled={m.user.id === currentUserId}
                  className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground disabled:opacity-50 sm:flex-none sm:py-1"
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
                    className="text-muted-foreground/60 hover:text-red-600 dark:hover:text-red-400"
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
const PLANS = [
  {
    key: 'STARTER' as const,
    name: 'Starter',
    tagline: 'For small sales teams',
    price: '$29',
    badge: 'Most popular',
    features: ['Unlimited pipelines', 'Up to 1,000 contacts', 'AI email writer', 'Task and meeting tracking'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
  },
  {
    key: 'PRO' as const,
    name: 'Pro',
    tagline: 'For growing businesses',
    price: '$79',
    badge: null,
    features: ['Unlimited contacts', 'All AI tools', 'Email campaigns', 'Team performance reports'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  },
  {
    key: 'ENTERPRISE' as const,
    name: 'Enterprise',
    tagline: 'For large organizations',
    price: 'Custom',
    badge: null,
    features: ['Everything in Pro', 'Dedicated support', 'Custom integrations', 'Priority onboarding'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE,
  },
];

function BillingTab({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [checkoutSecret, setCheckoutSecret] = useState<string | null>(null);
  const [checkoutPlanName, setCheckoutPlanName] = useState<string | null>(null);
  const [intentError, setIntentError] = useState<string | null>(null);
  const [startingPlan, setStartingPlan] = useState<string | null>(null);

  const { data: subscription, isLoading } = useQuery({
    queryKey: ['subscription', orgId],
    queryFn: () => getSubscription(orgId),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelSubscription(orgId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscription', orgId] }),
  });

  const startCheckout = async (priceId: string | undefined, planKey: string, planName: string) => {
    if (!priceId) return;
    setStartingPlan(planKey);
    setIntentError(null);
    try {
      const { clientSecret } = await createSubscriptionIntent(orgId, priceId, planKey);
      setCheckoutSecret(clientSecret);
      setCheckoutPlanName(planName);
    } catch (err) {
      setIntentError(err instanceof Error ? err.message : 'Could not start checkout. Please try again.');
    } finally {
      setStartingPlan(null);
    }
  };

  const closeCheckout = () => {
    setCheckoutSecret(null);
    setCheckoutPlanName(null);
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const isActive = subscription?.status === 'ACTIVE';
  const currentPlan = isActive ? subscription?.plan : null;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="rounded-md border border-border bg-card p-4">
        <div className="mb-2 flex items-center gap-2">
          <CreditCard className="h-4 w-4 flex-shrink-0 text-foreground" />
          <p className="text-sm font-semibold text-foreground">Current plan: {subscription?.plan ?? 'FREE'}</p>
        </div>
        {subscription?.status && <p className="text-sm text-muted-foreground">Status: {subscription.status}</p>}
        {subscription?.currentPeriodEnd && (
          <p className="text-xs text-muted-foreground">
            Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
          </p>
        )}
        {isActive && (
          <button
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
            className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950 sm:w-auto sm:py-1.5"
          >
            {cancelMutation.isPending ? 'Cancelling...' : 'Cancel subscription'}
          </button>
        )}
      </div>

      {intentError && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          {intentError}
        </p>
      )}

      {checkoutSecret ? (
        <div className="rounded-md border border-border bg-card p-4 sm:p-5">
          <p className="mb-4 text-sm font-semibold text-foreground">Subscribe to {checkoutPlanName}</p>
          <CheckoutForm
            clientSecret={checkoutSecret}
            onCancel={() => {
              closeCheckout();
              router.push('/billing/cancelled');
            }}
            onSuccess={() => {
              closeCheckout();
              queryClient.invalidateQueries({ queryKey: ['subscription', orgId] });
              router.push('/billing/success');
            }}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.key;
            const notConfigured = !plan.priceId;

            return (
              <div
                key={plan.key}
                className={`relative rounded-md border p-5 ${
                  plan.key === 'STARTER' ? 'border-2 border-foreground' : 'border-border'
                } bg-card`}
              >
                {plan.badge && (
                  <span className="mb-2 inline-block rounded-full bg-foreground px-2.5 py-0.5 text-xs font-medium text-background">
                    {plan.badge}
                  </span>
                )}
                {isCurrent && (
                  <span className="mb-2 inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    Current plan
                  </span>
                )}
                <p className="text-lg font-semibold text-foreground">{plan.name}</p>
                <p className="text-sm text-muted-foreground">{plan.tagline}</p>
                <p className="mt-3 text-3xl font-bold text-foreground">
                  {plan.price}
                  {plan.price !== 'Custom' && <span className="text-sm font-normal text-muted-foreground">/month</span>}
                </p>
                <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                  {plan.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
                <button
                  onClick={() => startCheckout(plan.priceId, plan.key, plan.name)}
                  disabled={isCurrent || notConfigured || startingPlan === plan.key}
                  className="mt-5 w-full rounded-md bg-muted px-4 py-2.5 text-sm font-medium text-foreground enabled:bg-primary enabled:text-primary-foreground disabled:opacity-50"
                >
                  {isCurrent
                    ? 'Current plan'
                    : notConfigured
                    ? 'Not configured'
                    : startingPlan === plan.key
                    ? 'Starting...'
                    : `Upgrade to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

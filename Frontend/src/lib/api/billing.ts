import { apiFetch } from '@/lib/api-client';
import type { Subscription } from '@/lib/types/billing';

export function getSubscription(orgId: string) {
  return apiFetch<Subscription>(`/organizations/${orgId}/billing/subscription`);
}

export function createCheckoutSession(orgId: string, priceId: string, plan: 'STARTER' | 'PRO' | 'ENTERPRISE') {
  return apiFetch<{ url: string }>(`/organizations/${orgId}/billing/checkout`, {
    method: 'POST',
    body: { priceId, plan },
  });
}

export function cancelSubscription(orgId: string) {
  return apiFetch<Subscription>(`/organizations/${orgId}/billing/cancel`, {
    method: 'POST',
  });
}

export function createSubscriptionIntent(orgId: string, priceId: string, plan: string) {
  return apiFetch<{ clientSecret: string; subscriptionId: string }>(
    `/organizations/${orgId}/billing/subscribe-intent`,
    {
      method: 'POST',
      body: { priceId, plan },
    },
  );
}
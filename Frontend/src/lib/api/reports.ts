import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/lib/store/auth-store';
import type { RevenueMonth, ConversionFunnel, PerformanceEntry, RankedEntry } from '@/lib/types/report';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export function getRevenue(orgId: string, months = 6) {
  return apiFetch<RevenueMonth[]>(`/organizations/${orgId}/reports/revenue?months=${months}`);
}

export function getConversion(orgId: string) {
  return apiFetch<ConversionFunnel>(`/organizations/${orgId}/reports/conversion`);
}

export function getPerformance(orgId: string) {
  return apiFetch<PerformanceEntry[]>(`/organizations/${orgId}/reports/performance`);
}

export function getTeamRanking(orgId: string) {
  return apiFetch<RankedEntry[]>(`/organizations/${orgId}/reports/team-ranking`);
}

// CSV export needs special handling: it's a file download, not JSON,
// so we fetch it as a blob and trigger a browser download manually.
export async function exportCsv(orgId: string, type: 'deals' | 'leads' | 'customers') {
  const token = useAuthStore.getState().accessToken;
  const res = await fetch(`${API_URL}/organizations/${orgId}/reports/export?type=${type}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Export failed');

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${type}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
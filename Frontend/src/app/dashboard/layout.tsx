'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/sidebar';
import { Topbar } from '@/components/topbar';
import { useAuthStore } from '@/lib/store/auth-store';
import { useOrgStore } from '@/lib/store/org-store';
import { apiFetch } from '@/lib/api-client';
import type { Organization } from '@/lib/store/org-store';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { accessToken, hasHydrated } = useAuthStore();
  const setOrganizations = useOrgStore((s) => s.setOrganizations);

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      router.replace('/login');
    }
  }, [hasHydrated, accessToken, router]);

  const { data: orgs } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => apiFetch<Organization[]>('/organizations'),
    enabled: hasHydrated && !!accessToken,
  });

  useEffect(() => {
    if (orgs) setOrganizations(orgs);
  }, [orgs, setOrganizations]);

  if (!hasHydrated || !accessToken) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6">{children}</main>
      </div>
    </div>
  );
}
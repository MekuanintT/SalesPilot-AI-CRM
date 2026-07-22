'use client';

import { useRouter } from 'next/navigation';
import { LogOut, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/lib/store/auth-store';
import { useOrgStore } from '@/lib/store/org-store';
import { apiFetch } from '@/lib/api-client';

export function Topbar() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { organizations, currentOrgId, setCurrentOrgId } = useOrgStore();

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore - logging out locally regardless
    }
    logout();
    router.push('/login');
  };

  const currentOrg = organizations.find((o) => o.id === currentOrgId);

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-2">
        {organizations.length > 0 && (
          <select
            value={currentOrgId ?? ''}
            onChange={(e) => setCurrentOrgId(e.target.value)}
            className="rounded-md border px-2 py-1 text-sm"
          >
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-600">{user?.email}</span>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </header>
  );
}
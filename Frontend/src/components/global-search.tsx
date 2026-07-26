'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search, Building2, User, UserCircle, Target, Kanban, Loader2 } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listCompanies } from '@/lib/api/companies';
import { listContacts } from '@/lib/api/contacts';
import { listCustomers } from '@/lib/api/customers';
import { listDeals } from '@/lib/api/deals';
import { getLeadsBoard } from '@/lib/api/leads';
import type { SearchResult, SearchResultType } from '@/lib/types/search';

const typeConfig: Record<SearchResultType, { label: string; icon: typeof Building2 }> = {
  company: { label: 'Companies', icon: Building2 },
  contact: { label: 'Contacts', icon: User },
  customer: { label: 'Customers', icon: UserCircle },
  lead: { label: 'Leads', icon: Target },
  deal: { label: 'Deals', icon: Kanban },
};

function useDebounced(value: string, delay = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function GlobalSearch() {
  const router = useRouter();
  const orgId = useOrgStore((s) => s.currentOrgId);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounced = useDebounced(query, 300);
  const active = debounced.trim().length >= 2 && !!orgId;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const { data: companies, isFetching: fCompanies } = useQuery({
    queryKey: ['search-companies', orgId, debounced],
    queryFn: () => listCompanies(orgId!, debounced),
    enabled: active,
  });

  const { data: contacts, isFetching: fContacts } = useQuery({
    queryKey: ['search-contacts', orgId, debounced],
    queryFn: () => listContacts(orgId!, debounced),
    enabled: active,
  });

  const { data: customers, isFetching: fCustomers } = useQuery({
    queryKey: ['search-customers', orgId, debounced],
    queryFn: () => listCustomers(orgId!, debounced),
    enabled: active,
  });

  const { data: deals, isFetching: fDeals } = useQuery({
    queryKey: ['search-deals-all', orgId],
    queryFn: () => listDeals(orgId!),
    enabled: active,
  });

  const { data: leadsBoard, isFetching: fLeads } = useQuery({
    queryKey: ['search-leads-board', orgId],
    queryFn: () => getLeadsBoard(orgId!),
    enabled: active,
  });

  const isFetching = fCompanies || fContacts || fCustomers || fDeals || fLeads;

  const results: SearchResult[] = [];

  companies?.slice(0, 5).forEach((c) =>
    results.push({ type: 'company', id: c.id, title: c.name, subtitle: c.industry ?? undefined, href: '/dashboard/companies' }),
  );

  contacts?.slice(0, 5).forEach((c) =>
    results.push({
      type: 'contact',
      id: c.id,
      title: (c.firstName + ' ' + (c.lastName ?? '')).trim(),
      subtitle: c.email ?? undefined,
      href: '/dashboard/contacts',
    }),
  );

  customers?.slice(0, 5).forEach((c) =>
    results.push({
      type: 'customer',
      id: c.id,
      title: c.name,
      subtitle: c.email ?? undefined,
      href: '/dashboard/customers/' + c.id,
    }),
  );

  const q = debounced.toLowerCase();

  if (leadsBoard) {
    Object.values(leadsBoard)
      .flat()
      .filter((l) => {
        const name = l.contact ? (l.contact.firstName + ' ' + (l.contact.lastName ?? '')) : '';
        const company = l.company?.name ?? '';
        return name.toLowerCase().includes(q) || company.toLowerCase().includes(q);
      })
      .slice(0, 5)
      .forEach((l) => {
        const name = l.contact
          ? (l.contact.firstName + ' ' + (l.contact.lastName ?? '')).trim()
          : l.company?.name || 'Untitled Lead';
        results.push({ type: 'lead', id: l.id, title: name, subtitle: l.stage, href: '/dashboard/leads' });
      });
  }

  deals
    ?.filter((d) => d.title.toLowerCase().includes(q))
    .slice(0, 5)
    .forEach((d) =>
      results.push({
        type: 'deal',
        id: d.id,
        title: d.title,
        subtitle: '$' + Number(d.value).toLocaleString(),
        href: '/dashboard/deals',
      }),
    );

  const grouped: Record<string, SearchResult[]> = {};
  results.forEach((r) => {
    if (!grouped[r.type]) grouped[r.type] = [];
    grouped[r.type].push(r);
  });

  const handleSelect = (r: SearchResult) => {
    router.push(r.href);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <div className="flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5">
        <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => query.length >= 2 && setOpen(true)}
          placeholder="Search"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {isFetching && active && <Loader2 className="h-3.5 w-3.5 flex-shrink-0 animate-spin text-muted-foreground" />}
      </div>

      {open && active && (
        <div className="absolute left-0 top-full z-50 mt-2 max-h-96 w-full min-w-[320px] overflow-y-auto rounded-lg border border-border bg-card p-2 shadow-lg">
          {results.length === 0 && !isFetching && (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              No results for &quot;{debounced}&quot;
            </p>
          )}
          {Object.keys(grouped).map((type) => {
            const config = typeConfig[type as SearchResultType];
            const Icon = config.icon;
            return (
              <div key={type} className="mb-1 last:mb-0">
                <p className="px-3 py-1 text-xs font-medium text-muted-foreground">{config.label}</p>
                {grouped[type].map((r) => (
                  <button
                    key={r.type + '-' + r.id}
                    onClick={() => handleSelect(r)}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-muted"
                  >
                    <Icon className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-sm text-foreground">{r.title}</p>
                      {r.subtitle && <p className="truncate text-xs text-muted-foreground">{r.subtitle}</p>}
                    </div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

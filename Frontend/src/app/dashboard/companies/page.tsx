'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listCompanies, createCompany, updateCompany, deleteCompany } from '@/lib/api/companies';
import type { Company } from '@/lib/types/company';
import { Modal } from '@/components/modal';
import { CompanyForm } from '@/components/companies/company-form';

export default function CompaniesPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies', orgId, search],
    queryFn: () => listCompanies(orgId!, search || undefined),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['companies', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createCompany>[1]) => createCompany(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateCompany>[2]) =>
      updateCompany(orgId!, editing!.id, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
      setEditing(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (companyId: string) => deleteCompany(orgId!, companyId),
    onSuccess: invalidate,
  });

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (company: Company) => {
    setEditing(company);
    setModalOpen(true);
  };

  const handleSubmit = (data: any) => {
    if (editing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (company: Company) => {
    if (confirm(`Delete "${company.name}"?`)) deleteMutation.mutate(company.id);
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Companies</h1>
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Company
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 sm:py-2">
        <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies..."
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>

      {isLoading && <p className="py-6 text-center text-sm text-muted-foreground">Loading...</p>}
      {!isLoading && companies?.length === 0 && (
        <p className="rounded-md border border-border bg-card py-6 text-center text-sm text-muted-foreground">
          No companies yet.
        </p>
      )}

      {!isLoading && companies && companies.length > 0 && (
        <>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 sm:hidden">
            {companies.map((company) => (
              <div key={company.id} className="rounded-md border border-border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{company.name}</p>
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <button onClick={() => openEdit(company)} className="text-muted-foreground hover:text-foreground">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(company)} className="text-muted-foreground hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>
                    <div className="text-muted-foreground/70">Domain</div>
                    <div className="font-medium text-foreground">{company.domain || '—'}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground/70">Industry</div>
                    <div className="font-medium text-foreground">{company.industry || '—'}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground/70">Size</div>
                    <div className="font-medium text-foreground">{company.size || '—'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: real table */}
          <div className="hidden overflow-hidden rounded-md border border-border bg-card sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Domain</th>
                  <th className="px-4 py-3 font-medium">Industry</th>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr key={company.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{company.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{company.domain || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{company.industry || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{company.size || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(company)} className="text-muted-foreground hover:text-foreground">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(company)} className="text-muted-foreground hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Company' : 'New Company'}
      >
        <CompanyForm
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          submitting={createMutation.isPending || updateMutation.isPending}
        />
      </Modal>
    </div>
  );
}
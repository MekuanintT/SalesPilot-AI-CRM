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

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Companies</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          New Company
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md border bg-white px-3 py-2">
        <Search className="h-4 w-4 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies..."
          className="flex-1 text-sm outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-md border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Domain</th>
              <th className="px-4 py-3 font-medium">Industry</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            )}
            {!isLoading && companies?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                  No companies yet.
                </td>
              </tr>
            )}
            {companies?.map((company) => (
              <tr key={company.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{company.name}</td>
                <td className="px-4 py-3 text-gray-600">{company.domain || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{company.industry || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{company.size || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(company)} className="text-gray-400 hover:text-gray-700">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${company.name}"?`)) deleteMutation.mutate(company.id);
                      }}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
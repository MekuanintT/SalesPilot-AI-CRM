'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listCustomers, createCustomer, updateCustomer, deleteCustomer } from '@/lib/api/customers';
import type { Customer } from '@/lib/types/customer';
import { Modal } from '@/components/modal';
import { CustomerForm } from '@/components/customers/customer-form';

export default function CustomersPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers', orgId, search],
    queryFn: () => listCustomers(orgId!, search || undefined),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['customers', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createCustomer>[1]) => createCustomer(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateCustomer>[2]) =>
      updateCustomer(orgId!, editing!.id, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
      setEditing(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (customerId: string) => deleteCustomer(orgId!, customerId),
    onSuccess: invalidate,
  });

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setModalOpen(true);
  };

  const handleSubmit = (data: any) => {
    if (editing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (customer: Customer) => {
    if (confirm(`Delete "${customer.name}"?`)) deleteMutation.mutate(customer.id);
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Customers</h1>
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Customer
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 sm:py-2">
        <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers..."
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
      </div>

      {isLoading && <p className="py-6 text-center text-sm text-muted-foreground">Loading...</p>}
      {!isLoading && customers?.length === 0 && (
        <p className="rounded-md border border-border bg-card py-6 text-center text-sm text-muted-foreground">
          No customers yet.
        </p>
      )}

      {!isLoading && customers && customers.length > 0 && (
        <>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 sm:hidden">
            {customers.map((customer) => (
              <div key={customer.id} className="rounded-md border border-border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <a href={`/dashboard/customers/${customer.id}`} className="font-medium hover:underline">
                    {customer.name}
                  </a>
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <button onClick={() => openEdit(customer)} className="text-muted-foreground hover:text-foreground">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(customer)} className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {customer.email && (
                    <div>
                      <span className="text-muted-foreground/70">Email: </span>
                      {customer.email}
                    </div>
                  )}
                  {customer.phone && (
                    <div>
                      <span className="text-muted-foreground/70">Phone: </span>
                      {customer.phone}
                    </div>
                  )}
                  {customer.company?.name && (
                    <div>
                      <span className="text-muted-foreground/70">Company: </span>
                      {customer.company.name}
                    </div>
                  )}
                </div>
                {customer.tags && customer.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {customer.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop: real table */}
          <div className="hidden overflow-hidden rounded-md border border-border bg-card sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Tags</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} className="border-b border-border last:border-0 hover:bg-muted">
                    <td className="px-4 py-3 font-medium">
                      <a href={`/dashboard/customers/${customer.id}`} className="hover:underline">
                        {customer.name}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{customer.email || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{customer.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {customer.tags?.map((tag) => (
                          <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{customer.company?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(customer)} className="text-muted-foreground hover:text-foreground">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(customer)} className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400">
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
        title={editing ? 'Edit Customer' : 'New Customer'}
      >
        {orgId && (
          <CustomerForm
            orgId={orgId}
            initial={editing ?? undefined}
            onSubmit={handleSubmit}
            submitting={createMutation.isPending || updateMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}
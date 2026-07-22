'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listContacts, createContact, updateContact, deleteContact } from '@/lib/api/contacts';
import type { Contact } from '@/lib/types/contact';
import { Modal } from '@/components/modal';
import ContactForm from '@/components/contacts/contact-form';

export default function ContactsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);

  const { data: contacts, isLoading } = useQuery({
    queryKey: ['contacts', orgId, search],
    queryFn: () => listContacts(orgId!, search || undefined),
    enabled: !!orgId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['contacts', orgId] });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof createContact>[1]) => createContact(orgId!, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateContact>[2]) =>
      updateContact(orgId!, editing!.id, input),
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
      setEditing(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (contactId: string) => deleteContact(orgId!, contactId),
    onSuccess: invalidate,
  });

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (contact: Contact) => {
    setEditing(contact);
    setModalOpen(true);
  };

  const handleSubmit = (data: any) => {
    if (editing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (contact: Contact) => {
    if (confirm(`Delete "${contact.firstName} ${contact.lastName || ''}"?`)) {
      deleteMutation.mutate(contact.id);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Contacts</h1>
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground sm:justify-start sm:py-2"
        >
          <Plus className="h-4 w-4" />
          New Contact
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 sm:py-2">
        <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts..."
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
      </div>

      {isLoading && <p className="py-6 text-center text-sm text-muted-foreground">Loading...</p>}
      {!isLoading && contacts?.length === 0 && (
        <p className="rounded-md border border-border bg-card py-6 text-center text-sm text-muted-foreground">
          No contacts yet.
        </p>
      )}

      {!isLoading && contacts && contacts.length > 0 && (
        <>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 sm:hidden">
            {contacts.map((contact) => (
              <div key={contact.id} className="rounded-md border border-border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">
                    {contact.firstName} {contact.lastName || ''}
                  </p>
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <button onClick={() => openEdit(contact)} className="text-muted-foreground hover:text-foreground">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(contact)} className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {contact.title && <p className="mt-0.5 text-xs text-muted-foreground">{contact.title}</p>}
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {contact.email && (
                    <div>
                      <span className="text-muted-foreground/70">Email: </span>
                      {contact.email}
                    </div>
                  )}
                  {contact.phone && (
                    <div>
                      <span className="text-muted-foreground/70">Phone: </span>
                      {contact.phone}
                    </div>
                  )}
                  {contact.company?.name && (
                    <div>
                      <span className="text-muted-foreground/70">Company: </span>
                      {contact.company.name}
                    </div>
                  )}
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
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-border last:border-0 hover:bg-muted">
                    <td className="px-4 py-3 font-medium">
                      {contact.firstName} {contact.lastName || ''}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{contact.email || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{contact.phone || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{contact.title || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{contact.company?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(contact)} className="text-muted-foreground hover:text-foreground">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(contact)} className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400">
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
        title={editing ? 'Edit Contact' : 'New Contact'}
      >
        {orgId && (
          <ContactForm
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
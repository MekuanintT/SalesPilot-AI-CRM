'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useOrgStore } from '@/lib/store/org-store';
import { listContacts, createContact, updateContact, deleteContact } from '@/lib/api/contacts';
import type { Contact } from '@/lib/types/contact';
import { Modal } from '@/components/modal';
import { ContactForm } from '@/components/contacts/contact-form';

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

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Contacts</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          New Contact
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md border bg-white px-3 py-2">
        <Search className="h-4 w-4 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts..."
          className="flex-1 text-sm outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-md border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50 text-left text-gray-600">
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
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            )}
            {!isLoading && contacts?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-gray-400">
                  No contacts yet.
                </td>
              </tr>
            )}
            {contacts?.map((contact) => (
              <tr key={contact.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">
                  {contact.firstName} {contact.lastName || ''}
                </td>
                <td className="px-4 py-3 text-gray-600">{contact.email || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{contact.phone || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{contact.title || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{contact.company?.name || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(contact)} className="text-gray-400 hover:text-gray-700">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${contact.firstName} ${contact.lastName || ''}"?`))
                          deleteMutation.mutate(contact.id);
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
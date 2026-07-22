import { apiFetch } from '@/lib/api-client';
import type { Contact, CreateContactInput, UpdateContactInput } from '@/lib/types/contact';

export function listContacts(orgId: string, search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiFetch<Contact[]>(`/organizations/${orgId}/contacts${query}`);
}

export function createContact(orgId: string, input: CreateContactInput) {
  return apiFetch<Contact>(`/organizations/${orgId}/contacts`, {
    method: 'POST',
    body: input,
  });
}

export function updateContact(orgId: string, contactId: string, input: UpdateContactInput) {
  return apiFetch<Contact>(`/organizations/${orgId}/contacts/${contactId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteContact(orgId: string, contactId: string) {
  return apiFetch<void>(`/organizations/${orgId}/contacts/${contactId}`, {
    method: 'DELETE',
  });
}
import { apiFetch } from '@/lib/api-client';
import type { Organization, Member, Invite } from '@/lib/types/organization';

export function getOrganization(orgId: string) {
  return apiFetch<Organization>(`/organizations/${orgId}`);
}

export function updateOrganization(orgId: string, name: string) {
  return apiFetch<Organization>(`/organizations/${orgId}`, {
    method: 'PATCH',
    body: { name },
  });
}

export function listMembers(orgId: string) {
  return apiFetch<Member[]>(`/organizations/${orgId}/members`);
}

export function updateMemberRole(orgId: string, memberId: string, role: Member['role']) {
  return apiFetch<Member>(`/organizations/${orgId}/members/${memberId}`, {
    method: 'PATCH',
    body: { role },
  });
}

export function removeMember(orgId: string, memberId: string) {
  return apiFetch<void>(`/organizations/${orgId}/members/${memberId}`, {
    method: 'DELETE',
  });
}

export function listInvites(orgId: string) {
  return apiFetch<Invite[]>(`/organizations/${orgId}/invites`);
}

export function createInvite(orgId: string, email: string, role: Member['role']) {
  return apiFetch<Invite>(`/organizations/${orgId}/invites`, {
    method: 'POST',
    body: { email, role },
  });
}

export function revokeInvite(orgId: string, inviteId: string) {
  return apiFetch<void>(`/organizations/${orgId}/invites/${inviteId}`, {
    method: 'DELETE',
  });
}
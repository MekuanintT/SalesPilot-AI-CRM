import { apiFetch } from '@/lib/api-client';
import type { Company, CreateCompanyInput, UpdateCompanyInput } from '@/lib/types/company';

export function listCompanies(orgId: string, search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiFetch<Company[]>(`/organizations/${orgId}/companies${query}`);
}

export function getCompany(orgId: string, companyId: string) {
  return apiFetch<Company>(`/organizations/${orgId}/companies/${companyId}`);
}

export function createCompany(orgId: string, input: CreateCompanyInput) {
  return apiFetch<Company>(`/organizations/${orgId}/companies`, {
    method: 'POST',
    body: input,
  });
}

export function updateCompany(orgId: string, companyId: string, input: UpdateCompanyInput) {
  return apiFetch<Company>(`/organizations/${orgId}/companies/${companyId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteCompany(orgId: string, companyId: string) {
  return apiFetch<void>(`/organizations/${orgId}/companies/${companyId}`, {
    method: 'DELETE',
  });
}
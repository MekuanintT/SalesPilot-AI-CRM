import { apiFetch } from '@/lib/api-client';
import type { Customer, CreateCustomerInput, UpdateCustomerInput } from '@/lib/types/customer';

export function listCustomers(orgId: string, search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiFetch<Customer[]>(`/organizations/${orgId}/customers${query}`);
}

export function createCustomer(orgId: string, input: CreateCustomerInput) {
  return apiFetch<Customer>(`/organizations/${orgId}/customers`, {
    method: 'POST',
    body: input,
  });
}

export function updateCustomer(orgId: string, customerId: string, input: UpdateCustomerInput) {
  return apiFetch<Customer>(`/organizations/${orgId}/customers/${customerId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteCustomer(orgId: string, customerId: string) {
  return apiFetch<void>(`/organizations/${orgId}/customers/${customerId}`, {
    method: 'DELETE',
  });
}
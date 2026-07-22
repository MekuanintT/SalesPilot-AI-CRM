import { apiFetch } from './api-client';

export interface LoginResult {
  requiresTwoFactor: boolean;
  accessToken?: string;
  refreshToken?: string;
  tempToken?: string;
}

export function login(email: string, password: string) {
  return apiFetch<LoginResult>('/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: { email, password },
  });
}

export function register(input: {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
  organizationName: string;
}) {
  return apiFetch('/auth/register', {
    method: 'POST',
    skipAuth: true,
    body: input,
  });
}

export function verify2fa(tempToken: string, code: string) {
  return apiFetch<{ accessToken: string; refreshToken: string }>('/auth/2fa/verify', {
    method: 'POST',
    skipAuth: true,
    body: { tempToken, code },
  });
}

export function getMe() {
  return apiFetch('/auth/me');
}
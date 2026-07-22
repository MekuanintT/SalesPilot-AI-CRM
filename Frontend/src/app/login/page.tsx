'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { login, verify2fa } from '@/lib/auth-api';
import { useAuthStore } from '@/lib/store/auth-store';
import { ApiError } from '@/lib/api-client';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const codeSchema = z.object({
  code: z.string().length(6, 'Enter the 6-digit code'),
});

type LoginForm = z.infer<typeof loginSchema>;
type CodeForm = z.infer<typeof codeSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setTokens = useAuthStore((s) => s.setTokens);
  const [error, setError] = useState<string | null>(null);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const {
    register: registerCode,
    handleSubmit: handleCodeSubmit,
    formState: { errors: codeErrors },
  } = useForm<CodeForm>({ resolver: zodResolver(codeSchema) });

  const onSubmit = async (data: LoginForm) => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await login(data.email, data.password);
      if (result.requiresTwoFactor && result.tempToken) {
        setTempToken(result.tempToken);
      } else if (result.accessToken && result.refreshToken) {
        setTokens(result.accessToken, result.refreshToken);
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const onCodeSubmit = async (data: CodeForm) => {
    if (!tempToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await verify2fa(tempToken, data.code);
      setTokens(result.accessToken, result.refreshToken);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid code');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-bold">
          {tempToken ? 'Enter your 2FA code' : 'Log in to SalesPilot'}
        </h1>

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        {!tempToken ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Email</label>
              <input
                type="email"
                {...registerField('email')}
                className="w-full rounded-md border px-3 py-2"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Password</label>
              <input
                type="password"
                {...registerField('password')}
                className="w-full rounded-md border px-3 py-2"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
            >
              {submitting ? 'Logging in...' : 'Log in'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleCodeSubmit(onCodeSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">6-digit code</label>
              <input
                type="text"
                maxLength={6}
                {...registerCode('code')}
                className="w-full rounded-md border px-3 py-2"
              />
              {codeErrors.code && (
                <p className="mt-1 text-sm text-red-600">{codeErrors.code.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
            >
              {submitting ? 'Verifying...' : 'Verify'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="underline">
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
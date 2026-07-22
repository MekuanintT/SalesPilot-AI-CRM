'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';

export default function BillingSuccessPage() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get('session_id');

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/dashboard/settings');
    }, 3000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <CheckCircle2 className="h-16 w-16 text-green-500" />
      <h1 className="text-2xl font-bold">Payment successful!</h1>
      <p className="max-w-md text-gray-500">
        Your subscription is being activated. This may take a few seconds while we
        confirm with Stripe.
      </p>
      {sessionId && (
        <p className="text-xs text-gray-300">Session: {sessionId}</p>
      )}
      <p className="text-sm text-gray-400">Redirecting you back to Settings...</p>
    </main>
  );
}
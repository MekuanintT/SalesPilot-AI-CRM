'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';

export default function BillingSuccessPage() {
  const router = useRouter();
  const params = useSearchParams();
  const paymentIntentId = params.get('payment_intent');
  const sessionId = params.get('session_id');

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/dashboard/settings');
    }, 3000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-8 text-center text-foreground">
      <CheckCircle2 className="h-16 w-16 text-green-500" />
      <h1 className="text-2xl font-bold">Payment successful!</h1>
      <p className="max-w-md text-muted-foreground">
        Your subscription is being activated. This may take a few seconds while we
        confirm with Stripe.
      </p>
      {(paymentIntentId || sessionId) && (
        <p className="text-xs text-muted-foreground/60">
          Reference: {paymentIntentId ?? sessionId}
        </p>
      )}
      <p className="text-sm text-muted-foreground">Redirecting you back to Settings...</p>
    </main>
  );
}
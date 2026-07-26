'use client';

import Link from 'next/link';
import { XCircle } from 'lucide-react';

export default function BillingCancelledPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-8 text-center text-foreground">
      <XCircle className="h-16 w-16 text-muted-foreground" />
      <h1 className="text-2xl font-bold">Checkout cancelled</h1>
      <p className="max-w-md text-muted-foreground">
        No worries — your plan hasn&apos;t changed. You can try again anytime from Settings.
      </p>
      <Link
        href="/dashboard/settings"
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Back to Settings
      </Link>
    </main>
  );
}
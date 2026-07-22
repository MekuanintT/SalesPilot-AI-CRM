'use client';

import Link from 'next/link';
import { XCircle } from 'lucide-react';

export default function BillingCancelledPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <XCircle className="h-16 w-16 text-gray-400" />
      <h1 className="text-2xl font-bold">Checkout cancelled</h1>
      <p className="max-w-md text-gray-500">
        No worries — your plan hasn&apos;t changed. You can try again anytime from Settings.
      </p>
      <Link href="/dashboard/settings" className="mt-2 rounded-md bg-black px-4 py-2 text-sm text-white">
        Back to Settings
      </Link>
    </main>
  );
}
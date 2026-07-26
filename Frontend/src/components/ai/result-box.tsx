'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export function ResultBox({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="relative rounded-md border border-border bg-muted/50 p-4">
      <button
        onClick={copy}
        className="absolute right-3 top-3 flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground hover:bg-muted"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre className="whitespace-pre-wrap pr-16 text-sm text-foreground">{content}</pre>
    </div>
  );
}
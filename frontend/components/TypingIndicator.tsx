'use client';

import { Bot } from 'lucide-react';

interface TypingIndicatorProps {
  label?: string;
}

export default function TypingIndicator({
  label = 'Checking hospital schedule...',
}: TypingIndicatorProps) {
  return (
    <div className="flex items-start gap-3" role="status" aria-live="polite">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--secondary)]/15 text-[var(--primary-dark)]">
        <Bot className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--primary)]" />
        </div>
        <span className="text-sm text-[var(--muted)]">{label}</span>
      </div>
    </div>
  );
}

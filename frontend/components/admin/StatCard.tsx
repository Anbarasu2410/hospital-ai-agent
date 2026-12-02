'use client';

import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'primary' | 'secondary' | 'success' | 'warning';
}

const TONE_MAP = {
  primary: 'bg-[var(--primary)]/12 text-[var(--primary-dark)]',
  secondary: 'bg-[var(--secondary)]/15 text-teal-800',
  success: 'bg-[var(--success)]/15 text-emerald-700',
  warning: 'bg-[var(--warning)]/15 text-amber-800',
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'primary',
}: StatCardProps) {
  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--muted)]">{title}</p>
          <p className="mt-2 text-2xl font-bold text-[var(--text)] sm:text-[28px] sm:leading-9">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${TONE_MAP[tone]}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

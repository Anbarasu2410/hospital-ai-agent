'use client';

import clsx from 'clsx';
import { CalendarCheck, MessageSquareHeart, ShieldCheck, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'AI Chat', icon: MessageSquareHeart },
  { href: '/doctors', label: 'Doctors', icon: Stethoscope },
  { href: '/my-appointments', label: 'My Appointments', icon: CalendarCheck },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--primary-dark)] text-white shadow-sm">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-semibold text-[var(--text)]">
              CityCare AI
            </span>
            <span className="hidden text-xs text-[var(--muted)] sm:block">
              Hospital Appointment Assistant
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === '/'
                ? pathname === '/' || pathname === '/chat'
                : pathname.startsWith(href);

            return (
              <Link
                key={href}
                href={href}
                title={label}
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] sm:px-3 sm:text-sm',
                  isActive
                    ? 'bg-[var(--primary)]/12 text-[var(--primary-dark)]'
                    : 'text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

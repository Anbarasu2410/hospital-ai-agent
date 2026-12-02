'use client';

import clsx from 'clsx';
import {
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { useState } from 'react';

export type AdminTab = 'overview' | 'doctors' | 'appointments';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  adminEmail: string;
  onLogout: () => void;
}

const ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'doctors', label: 'Doctors & Schedules', icon: Stethoscope },
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
];

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  adminEmail,
  onLogout,
}: AdminSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <aside className="w-full shrink-0 md:w-64">
      {/* Mobile Header Toggle */}
      <div className="flex items-center justify-between rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm md:hidden">
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">Admin Portal</p>
          <p className="text-xs text-[var(--muted)]">{adminEmail}</p>
        </div>
        <button
          type="button"
          aria-label="Toggle admin menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-[12px] border border-[var(--border)] p-2 text-[var(--text)]"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Panel */}
      <div
        className={clsx(
          'mt-2 flex-col justify-between rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm md:mt-0 md:flex',
          mobileOpen ? 'flex' : 'hidden'
        )}
      >
        <div className="space-y-4">
          <div className="hidden border-b border-[var(--border)] pb-3 md:block">
            <p className="text-sm font-semibold text-[var(--text)]">
              Admin Console
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{adminEmail}</p>
          </div>

          <nav aria-label="Admin sections" className="space-y-1">
            {ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectTab(id);
                    setMobileOpen(false);
                  }}
                  className={clsx(
                    'flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    isActive
                      ? 'bg-[var(--primary-dark)] text-white shadow-xs'
                      : 'text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--text)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--error)]/40 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

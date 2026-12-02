'use client';

import { Calendar, Clock } from 'lucide-react';
import type { SlotAvailability } from '@/types/hospital';

interface SlotSelectorProps {
  slots: SlotAvailability;
  onSelectSlot: (slotTime: string, slots: SlotAvailability) => void;
  disabled?: boolean;
}

export default function SlotSelector({
  slots,
  onSelectSlot,
  disabled = false,
}: SlotSelectorProps) {
  const hasAvailable = slots.available_slots.length > 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">
            {slots.doctor_name}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <Calendar className="h-3.5 w-3.5 text-[var(--secondary)]" aria-hidden="true" />
            <span>{slots.date}</span>
            <span>•</span>
            <span>{slots.location}</span>
          </p>
        </div>
        <span className="text-xs font-medium text-[var(--muted)]">
          {slots.available_slots.length} open{' '}
          {slots.available_slots.length === 1 ? 'slot' : 'slots'}
        </span>
      </div>

      {!hasAvailable ? (
        <p className="rounded-[12px] bg-[var(--background)] px-3 py-2 text-sm text-[var(--muted)]">
          No open slots available on {slots.date}. Ask for another weekday.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Available appointment times">
          {slots.available_slots.map((time) => (
            <button
              key={time}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSlot(time, slots)}
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--primary)]/40 bg-[var(--background)] px-3 py-1.5 text-sm font-medium text-[var(--primary-dark)] transition-colors hover:border-[var(--primary-dark)] hover:bg-[var(--primary-dark)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {time}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

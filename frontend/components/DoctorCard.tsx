'use client';

import clsx from 'clsx';
import { Award, CalendarClock, MapPin, Stethoscope } from 'lucide-react';
import type { Doctor } from '@/types/hospital';

interface DoctorCardProps {
  doctor: Doctor;
  onSelectDoctor?: (doctor: Doctor) => void;
  disabled?: boolean;
}

export default function DoctorCard({
  doctor,
  onSelectDoctor,
  disabled = false,
}: DoctorCardProps) {
  const isActive = doctor.status === 'ACTIVE';

  return (
    <article className="flex flex-col justify-between gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--text)]">
              {doctor.name}
            </h3>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--primary-dark)]">
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              {doctor.speciality}
            </span>
          </div>
          <span
            className={clsx(
              'rounded-full px-2 py-0.5 text-xs font-medium',
              isActive
                ? 'bg-[var(--success)]/15 text-emerald-700'
                : 'bg-[var(--muted)]/15 text-[var(--muted)]'
            )}
          >
            {doctor.status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-[var(--secondary)]" aria-hidden="true" />
            {doctor.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Award className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            {doctor.experience_years} yrs exp
          </span>
        </div>
      </div>

      {onSelectDoctor && (
        <button
          type="button"
          disabled={disabled || !isActive}
          onClick={() => onSelectDoctor(doctor)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] border border-[var(--primary)]/30 bg-[var(--primary)]/8 px-3 py-2 text-sm font-medium text-[var(--primary-dark)] transition-colors hover:bg-[var(--primary)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
          Check available slots
        </button>
      )}
    </article>
  );
}

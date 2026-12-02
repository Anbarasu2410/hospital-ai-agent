'use client';

import clsx from 'clsx';
import { Calendar, Clock, MapPin, User, XCircle } from 'lucide-react';
import type { Appointment } from '@/types/hospital';

interface AppointmentCardProps {
  appointment: Appointment;
  onCancel?: (appointment: Appointment) => void;
  disabled?: boolean;
}

export default function AppointmentCard({
  appointment,
  onCancel,
  disabled = false,
}: AppointmentCardProps) {
  const isBooked = appointment.status === 'BOOKED';

  return (
    <article className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--primary-dark)]">
            {appointment.appointment_id}
          </span>
          <h3 className="text-base font-semibold text-[var(--text)]">
            {appointment.doctor_name || appointment.doctor_id}
          </h3>
          {appointment.speciality && (
            <p className="text-sm text-[var(--muted)]">{appointment.speciality}</p>
          )}
        </div>
        <span
          className={clsx(
            'rounded-full px-2.5 py-0.5 text-xs font-semibold',
            isBooked
              ? 'bg-[var(--success)]/15 text-emerald-700'
              : 'bg-[var(--error)]/12 text-red-700'
          )}
        >
          {appointment.status}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-[var(--text)] sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          <span>{appointment.date}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          <span>{appointment.time}</span>
        </div>
        {appointment.location && (
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <MapPin className="h-4 w-4 text-[var(--secondary)]" aria-hidden="true" />
            <span>{appointment.location}</span>
          </div>
        )}
        {appointment.patient_name && (
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <User className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
            <span>
              {appointment.patient_name}
              {appointment.patient_phone ? ` (${appointment.patient_phone})` : ''}
            </span>
          </div>
        )}
      </div>

      {isBooked && onCancel && (
        <div className="mt-4 flex justify-end border-t border-[var(--border)] pt-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCancel(appointment)}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-[var(--error)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--error)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Cancel appointment
          </button>
        </div>
      )}
    </article>
  );
}

'use client';

import clsx from 'clsx';
import {
  AlertCircle,
  CalendarX,
  CheckCircle2,
  Loader2,
  Phone,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import AppointmentCard from '@/components/AppointmentCard';
import Navbar from '@/components/Navbar';
import {
  ApiError,
  cancelAppointment,
  fetchAppointmentById,
  lookupAppointmentsByPhone,
  type PatientRecord,
} from '@/services/api';
import type { Appointment } from '@/types/hospital';

type LookupMode = 'phone' | 'id';
type StatusFilter = 'ALL' | 'BOOKED' | 'CANCELLED';

export default function MyAppointmentsPage() {
  const [mode, setMode] = useState<LookupMode>('phone');
  const [queryValue, setQueryValue] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pendingCancel, setPendingCancel] = useState<Appointment | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = queryValue.trim();
    if (!trimmed || isLoading) return;

    setIsLoading(true);
    setErrorMsg(null);
    setActionBanner(null);
    setPendingCancel(null);
    setHasSearched(true);

    try {
      if (mode === 'phone') {
        const res = await lookupAppointmentsByPhone(trimmed);
        setPatient(res.patient);
        setAppointments(res.appointments);
      } else {
        const apt = await fetchAppointmentById(trimmed.toUpperCase());
        setPatient(null);
        setAppointments([apt]);
      }
    } catch (err) {
      setPatient(null);
      setAppointments([]);
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Could not look up appointments. Please verify your details.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function confirmCancel() {
    if (!pendingCancel || isCancelling) return;
    setIsCancelling(true);
    setErrorMsg(null);

    try {
      const updated = await cancelAppointment(pendingCancel.appointment_id);
      setAppointments((prev) =>
        prev.map((a) =>
          a.appointment_id === updated.appointment_id ? updated : a
        )
      );
      setActionBanner(
        `Appointment ${updated.appointment_id} has been cancelled.`
      );
      setPendingCancel(null);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Unable to cancel appointment. Please try again.'
      );
    } finally {
      setIsCancelling(false);
    }
  }

  const visibleAppointments = appointments.filter((apt) =>
    statusFilter === 'ALL' ? true : apt.status === statusFilter
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)] sm:text-[28px] sm:leading-9">
              My Appointments
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)] sm:text-base">
              Verify your phone number or enter an appointment ID to view or cancel bookings.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] shadow-xs hover:border-[var(--primary)] hover:text-[var(--primary-dark)]"
          >
            Book new in AI Chat
          </Link>
        </div>

        {/* Lookup Card */}
        <section
          aria-label="Find your appointments"
          className="space-y-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setQueryValue('');
                setErrorMsg(null);
              }}
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-sm font-medium transition-colors',
                mode === 'phone'
                  ? 'bg-[var(--primary-dark)] text-white'
                  : 'bg-[var(--background)] text-[var(--muted)] hover:text-[var(--text)]'
              )}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              By Phone Number
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('id');
                setQueryValue('');
                setErrorMsg(null);
              }}
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-sm font-medium transition-colors',
                mode === 'id'
                  ? 'bg-[var(--primary-dark)] text-white'
                  : 'bg-[var(--background)] text-[var(--muted)] hover:text-[var(--text)]'
              )}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              By Appointment ID
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="lookup-input" className="sr-only">
                {mode === 'phone' ? 'Phone number' : 'Appointment ID'}
              </label>
              <input
                id="lookup-input"
                type={mode === 'phone' ? 'tel' : 'text'}
                required
                value={queryValue}
                onChange={(e) => setQueryValue(e.target.value)}
                placeholder={
                  mode === 'phone'
                    ? 'Enter your registered phone number (e.g. 9876543211)'
                    : 'Enter Appointment ID (e.g. APT-1001)'
                }
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !queryValue.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoading ? 'Checking...' : 'View Appointments'}
            </button>
          </form>
        </section>

        {/* Success / Cancel Banner */}
        {actionBanner && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[16px] border border-[var(--success)]/30 bg-[var(--success)]/10 p-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{actionBanner}</span>
          </div>
        )}

        {/* Cancel Confirmation Prompt */}
        {pendingCancel && (
          <div
            role="alertdialog"
            aria-label="Confirm appointment cancellation"
            className="space-y-3 rounded-[16px] border border-[var(--warning)]/50 bg-[var(--warning)]/10 p-4 shadow-sm"
          >
            <p className="text-sm font-semibold text-[var(--text)]">
              Confirm cancellation of {pendingCancel.appointment_id}?
            </p>
            <p className="text-sm text-[var(--muted)]">
              {pendingCancel.doctor_name} • {pendingCancel.date} at{' '}
              {pendingCancel.time}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setPendingCancel(null)}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--text)]"
              >
                Keep appointment
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void confirmCancel()}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[var(--error)] px-4 py-1.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
              >
                {isCancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                {isCancelling ? 'Cancelling...' : 'Yes, cancel appointment'}
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)] shadow-sm"
          >
            <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
            <span>Fetching your appointments from hospital schedule...</span>
          </div>
        )}

        {/* Error State */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[16px] border border-[var(--error)]/30 bg-[var(--error)]/8 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Results */}
        {!isLoading && hasSearched && !errorMsg && (
          <section aria-label="Appointment results" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[var(--muted)]">
                {patient ? (
                  <span>
                    Showing appointments for{' '}
                    <strong className="text-[var(--text)]">{patient.name}</strong> (
                    {patient.phone})
                  </span>
                ) : (
                  <span>{appointments.length} appointment found</span>
                )}
              </div>

              {appointments.length > 0 && (
                <div className="flex gap-1.5">
                  {(['ALL', 'BOOKED', 'CANCELLED'] as StatusFilter[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        className={clsx(
                          'rounded-[12px] px-3 py-1 text-xs font-medium',
                          statusFilter === status
                            ? 'bg-[var(--primary-dark)] text-white'
                            : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                        )}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {visibleAppointments.length === 0 ? (
              <div className="flex flex-col items-center rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
                <CalendarX
                  className="h-8 w-8 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-base font-medium text-[var(--text)]">
                  No appointments found
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Need to schedule a visit? Start a quick chat with our AI assistant.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {visibleAppointments.map((apt) => (
                  <AppointmentCard
                    key={apt.appointment_id}
                    appointment={apt}
                    onCancel={(item) => setPendingCancel(item)}
                    disabled={isCancelling}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

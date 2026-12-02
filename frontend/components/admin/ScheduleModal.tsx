'use client';

import { AlertCircle, Clock, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import type { Doctor, Schedule } from '@/types/hospital';

const WEEKDAY_LABELS: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

interface ScheduleModalProps {
  doctor: Doctor;
  existingSchedules: Schedule[];
  onClose: () => void;
  onSave: (values: {
    doctor_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_minutes: number;
  }) => Promise<void>;
}

export default function ScheduleModal({
  doctor,
  existingSchedules,
  onClose,
  onSave,
}: ScheduleModalProps) {
  const firstExisting = existingSchedules[0];
  const [dayOfWeek, setDayOfWeek] = useState(firstExisting?.day_of_week ?? 1);
  const [startTime, setStartTime] = useState(firstExisting?.start_time || '09:00');
  const [endTime, setEndTime] = useState(firstExisting?.end_time || '13:00');
  const [slotMinutes, setSlotMinutes] = useState(
    firstExisting?.slot_minutes ?? 30
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleDayChange(nextDay: number) {
    setDayOfWeek(nextDay);
    const match = existingSchedules.find((s) => s.day_of_week === nextDay);
    if (match) {
      setStartTime(match.start_time);
      setEndTime(match.end_time);
      setSlotMinutes(match.slot_minutes);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSave({
        doctor_id: doctor.doctor_id,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: slotMinutes,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save schedule.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Set schedule for ${doctor.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-lg rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text)]">
              Schedule Setup — {doctor.name}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {doctor.speciality} • {doctor.location}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close schedule modal"
            onClick={onClose}
            className="rounded-[12px] p-1.5 text-[var(--muted)] hover:bg-[var(--background)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Existing Schedule Chips */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">
            Current weekly hours
          </p>
          {existingSchedules.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              No schedule configured yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {existingSchedules
                .slice()
                .sort((a, b) => a.day_of_week - b.day_of_week)
                .map((s) => (
                  <button
                    key={s.schedule_id}
                    type="button"
                    onClick={() => handleDayChange(s.day_of_week)}
                    className="inline-flex items-center gap-1 rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs text-[var(--text)] hover:border-[var(--primary)]"
                  >
                    <Clock className="h-3 w-3 text-[var(--primary)]" />
                    {WEEKDAY_LABELS[s.day_of_week]?.slice(0, 3)}: {s.start_time}–
                    {s.end_time} ({s.slot_minutes}m)
                  </button>
                ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sched-day"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Day of Week
              </label>
              <select
                id="sched-day"
                value={dayOfWeek}
                onChange={(e) => handleDayChange(Number(e.target.value))}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              >
                {Object.entries(WEEKDAY_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sched-duration"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Slot Duration (minutes)
              </label>
              <select
                id="sched-duration"
                value={slotMinutes}
                onChange={(e) => setSlotMinutes(Number(e.target.value))}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              >
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sched-start"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Start Time (HH:mm)
              </label>
              <input
                id="sched-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
            <div>
              <label
                htmlFor="sched-end"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                End Time (HH:mm)
              </label>
              <input
                id="sched-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-3 py-2 text-xs text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary)] disabled:opacity-50"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

import { AlertCircle, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import type { Department, Doctor } from '@/types/hospital';

interface DoctorFormModalProps {
  doctor: Doctor | null;
  departments: Department[];
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    speciality: string;
    location: string;
    experience_years: number;
    department_id: string;
    status: 'ACTIVE' | 'INACTIVE';
  }) => Promise<void>;
}

export default function DoctorFormModal({
  doctor,
  departments,
  onClose,
  onSubmit,
}: DoctorFormModalProps) {
  const [name, setName] = useState(doctor?.name || '');
  const [departmentId, setDepartmentId] = useState(
    doctor?.department_id || departments[0]?.department_id || ''
  );
  const [speciality, setSpeciality] = useState(
    doctor?.speciality || departments[0]?.department_name || ''
  );
  const [location, setLocation] = useState(doctor?.location || 'Madurai');
  const [experienceYears, setExperienceYears] = useState(
    String(doctor?.experience_years ?? 5)
  );
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>(
    doctor?.status || 'ACTIVE'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleDepartmentChange(nextDeptId: string) {
    setDepartmentId(nextDeptId);
    const found = departments.find((d) => d.department_id === nextDeptId);
    if (found && !doctor) {
      setSpeciality(found.department_name);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        speciality: speciality.trim(),
        location: location.trim(),
        experience_years: Number.parseInt(experienceYears, 10) || 0,
        department_id: departmentId,
        status,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save doctor.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={doctor ? 'Edit Doctor' : 'Add Doctor'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-lg rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg font-semibold text-[var(--text)]">
            {doctor ? `Edit ${doctor.name}` : 'Add New Doctor'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-[12px] p-1.5 text-[var(--muted)] hover:bg-[var(--background)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="doc-name"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Doctor Name *
            </label>
            <input
              id="doc-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Kavitha Raman"
              className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="doc-dept"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Department *
              </label>
              <select
                id="doc-dept"
                value={departmentId}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              >
                {departments.map((d) => (
                  <option key={d.department_id} value={d.department_id}>
                    {d.department_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="doc-spec"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Speciality *
              </label>
              <input
                id="doc-spec"
                type="text"
                required
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="doc-loc"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Location *
              </label>
              <input
                id="doc-loc"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Madurai"
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>

            <div>
              <label
                htmlFor="doc-exp"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Experience (yrs) *
              </label>
              <input
                id="doc-exp"
                type="number"
                required
                min={0}
                max={80}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>

            <div>
              <label
                htmlFor="doc-status"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Status
              </label>
              <select
                id="doc-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')
                }
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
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
              {isSaving ? 'Saving to Sheet...' : doctor ? 'Update Doctor' : 'Add Doctor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

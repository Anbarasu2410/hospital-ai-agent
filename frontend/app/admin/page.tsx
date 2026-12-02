'use client';

import clsx from 'clsx';
import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminSidebar, { type AdminTab } from '@/components/admin/AdminSidebar';
import DoctorFormModal from '@/components/admin/DoctorFormModal';
import ScheduleModal from '@/components/admin/ScheduleModal';
import StatCard from '@/components/admin/StatCard';
import Navbar from '@/components/Navbar';
import {
  adminCreateDoctor,
  adminDeactivateDoctor,
  adminLogin,
  adminSaveSchedule,
  adminUpdateAppointmentStatus,
  adminUpdateDoctor,
  ApiError,
  fetchAdminDashboard,
} from '@/services/api';
import type { AdminDashboardData, Doctor } from '@/types/hospital';

const ADMIN_TOKEN_KEY = 'hospital_admin_token';
const ADMIN_EMAIL_KEY = 'hospital_admin_email';

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@hospital.com');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Login form state
  const [emailInput, setEmailInput] = useState('admin@hospital.com');
  const [passwordInput, setPasswordInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [isLoadingDash, setIsLoadingDash] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modals & Filters
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [scheduleDoctor, setScheduleDoctor] = useState<Doctor | null>(null);
  const [aptStatusFilter, setAptStatusFilter] = useState<
    'ALL' | 'BOOKED' | 'CANCELLED'
  >('ALL');
  const [aptSearch, setAptSearch] = useState('');
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  const handleSessionExpired = useCallback(() => {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    window.sessionStorage.removeItem(ADMIN_EMAIL_KEY);
    setToken(null);
    setDashboard(null);
  }, []);

  const refreshDashboard = useCallback(
    async (activeToken: string) => {
      setIsLoadingDash(true);
      setDashError(null);
      try {
        const data = await fetchAdminDashboard(activeToken);
        setDashboard(data);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleSessionExpired();
          setLoginError('Your admin session expired. Please sign in again.');
          return;
        }
        setDashError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load admin dashboard.'
        );
      } finally {
        setIsLoadingDash(false);
      }
    },
    [handleSessionExpired]
  );

  useEffect(() => {
    let active = true;
    const savedToken = window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
    const savedEmail = window.sessionStorage.getItem(ADMIN_EMAIL_KEY);

    if (!savedToken) {
      Promise.resolve().then(() => {
        if (active) setIsCheckingAuth(false);
      });
      return () => {
        active = false;
      };
    }

    fetchAdminDashboard(savedToken)
      .then((data) => {
        if (!active) return;
        setToken(savedToken);
        if (savedEmail) setAdminEmail(savedEmail);
        setDashboard(data);
      })
      .catch(() => {
        if (!active) return;
        window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        window.sessionStorage.removeItem(ADMIN_EMAIL_KEY);
      })
      .finally(() => {
        if (active) setIsCheckingAuth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoggingIn) return;
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const res = await adminLogin(emailInput.trim(), passwordInput);
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      window.sessionStorage.setItem(ADMIN_EMAIL_KEY, res.admin.email);
      setToken(res.token);
      setAdminEmail(res.admin.email);
      setPasswordInput('');
      await refreshDashboard(res.token);
    } catch (err) {
      setLoginError(
        err instanceof ApiError ? err.message : 'Unable to sign in.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleSaveDoctor(values: {
    name: string;
    speciality: string;
    location: string;
    experience_years: number;
    department_id: string;
    status: 'ACTIVE' | 'INACTIVE';
  }) {
    if (!token) return;
    if (editingDoctor) {
      await adminUpdateDoctor(token, editingDoctor.doctor_id, values);
      setToast(`Updated ${values.name}.`);
    } else {
      const created = await adminCreateDoctor(token, values);
      setToast(`Added ${created.name} (${created.doctor_id}).`);
    }
    await refreshDashboard(token);
  }

  async function handleToggleDoctorStatus(doctor: Doctor) {
    if (!token || busyRowId) return;
    setBusyRowId(doctor.doctor_id);
    setDashError(null);
    try {
      if (doctor.status === 'ACTIVE') {
        await adminDeactivateDoctor(token, doctor.doctor_id);
        setToast(`${doctor.name} marked INACTIVE.`);
      } else {
        await adminUpdateDoctor(token, doctor.doctor_id, { status: 'ACTIVE' });
        setToast(`${doctor.name} marked ACTIVE.`);
      }
      await refreshDashboard(token);
    } catch (err) {
      setDashError(
        err instanceof ApiError ? err.message : 'Failed to update doctor status.'
      );
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleSaveSchedule(values: {
    doctor_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_minutes: number;
  }) {
    if (!token) return;
    const res = await adminSaveSchedule(token, values);
    setToast(
      res.updated
        ? `Updated schedule ${res.schedule.schedule_id}.`
        : `Created schedule ${res.schedule.schedule_id}.`
    );
    await refreshDashboard(token);
  }

  async function handleAppointmentStatus(
    appointmentId: string,
    nextStatus: 'BOOKED' | 'CANCELLED'
  ) {
    if (!token || busyRowId) return;
    setBusyRowId(appointmentId);
    setDashError(null);
    try {
      await adminUpdateAppointmentStatus(token, appointmentId, nextStatus);
      setToast(`Appointment ${appointmentId} updated to ${nextStatus}.`);
      await refreshDashboard(token);
    } catch (err) {
      setDashError(
        err instanceof ApiError
          ? err.message
          : 'Failed to update appointment status.'
      );
    } finally {
      setBusyRowId(null);
    }
  }

  const filteredAppointments = useMemo(() => {
    const list = dashboard?.appointments || [];
    const q = aptSearch.trim().toLowerCase();
    return list.filter((apt) => {
      if (aptStatusFilter !== 'ALL' && apt.status !== aptStatusFilter) {
        return false;
      }
      if (q) {
        const hay = `${apt.appointment_id} ${apt.patient_name || ''} ${
          apt.patient_phone || ''
        } ${apt.doctor_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dashboard, aptStatusFilter, aptSearch]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {isCheckingAuth ? (
          <div className="flex items-center justify-center py-20 text-sm text-[var(--muted)]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[var(--primary)]" />
            Loading admin portal...
          </div>
        ) : !token ? (
          /* Login Card */
          <div className="mx-auto max-w-md rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--primary-dark)] text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-[var(--text)]">
                  Hospital Admin Login
                </h1>
                <p className="text-xs text-[var(--muted)]">
                  Sign in to manage doctors, schedules, and appointments.
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1 block text-xs font-medium text-[var(--muted)]"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1 block text-xs font-medium text-[var(--muted)]"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-3 py-2 text-xs text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[var(--primary)] disabled:opacity-50"
              >
                {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                {isLoggingIn ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        ) : (
          /* Authenticated Dashboard Layout */
          <div className="flex flex-col gap-6 md:flex-row">
            <AdminSidebar
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              adminEmail={adminEmail}
              onLogout={handleSessionExpired}
            />

            <div className="min-w-0 flex-1 space-y-6">
              {/* Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[var(--text)]">
                    {activeTab === 'overview'
                      ? 'Hospital Overview'
                      : activeTab === 'doctors'
                        ? 'Doctors & Schedules'
                        : 'Appointments Management'}
                  </h1>
                  <p className="text-xs text-[var(--muted)] sm:text-sm">
                    Live synced with Hospital_AI_Database (Google Sheets)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activeTab === 'doctors' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDoctor(null);
                        setDoctorModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[var(--primary)]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Doctor
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isLoadingDash}
                    onClick={() => void refreshDashboard(token)}
                    className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--text)] shadow-xs hover:border-[var(--primary)] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={clsx('h-4 w-4', isLoadingDash && 'animate-spin')}
                    />
                    {isLoadingDash ? 'Syncing...' : 'Refresh'}
                  </button>
                </div>
              </div>

              {toast && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--success)]/30 bg-[var(--success)]/10 px-4 py-2.5 text-sm text-emerald-800"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{toast}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="text-xs font-medium underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {dashError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{dashError}</span>
                </div>
              )}

              {isLoadingDash && !dashboard ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-28 animate-pulse rounded-[16px] border border-[var(--border)] bg-[var(--surface)]"
                    />
                  ))}
                </div>
              ) : (
                dashboard && (
                  <>
                    {/* Overview Tab */}
                    {activeTab === 'overview' && (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                          <StatCard
                            title="Active Doctors"
                            value={dashboard.stats.activeDoctors}
                            subtitle={`${dashboard.stats.totalDoctors} total registered`}
                            icon={Stethoscope}
                            tone="primary"
                          />
                          <StatCard
                            title="Registered Patients"
                            value={dashboard.stats.totalPatients}
                            subtitle="Unique phone profiles"
                            icon={Users}
                            tone="secondary"
                          />
                          <StatCard
                            title="Booked Appointments"
                            value={dashboard.stats.bookedAppointments}
                            subtitle={`${dashboard.stats.cancelledAppointments} cancelled`}
                            icon={CalendarCheck}
                            tone="success"
                          />
                          <StatCard
                            title="Today's Bookings"
                            value={dashboard.stats.todayAppointments}
                            subtitle={`${dashboard.stats.totalAppointments} total rows`}
                            icon={CalendarClock}
                            tone="warning"
                          />
                        </div>

                        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                          <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-[var(--text)]">
                              Recent Appointments
                            </h2>
                            <button
                              type="button"
                              onClick={() => setActiveTab('appointments')}
                              className="text-xs font-medium text-[var(--primary-dark)] hover:underline"
                            >
                              View all
                            </button>
                          </div>

                          {dashboard.appointments.length === 0 ? (
                            <p className="py-6 text-center text-sm text-[var(--muted)]">
                              No appointments recorded yet.
                            </p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                  <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
                                    <th className="py-2 pr-4">ID</th>
                                    <th className="py-2 pr-4">Patient</th>
                                    <th className="py-2 pr-4">Doctor</th>
                                    <th className="py-2 pr-4">Date & Time</th>
                                    <th className="py-2">Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {dashboard.appointments.slice(0, 6).map((apt) => (
                                    <tr
                                      key={apt.appointment_id}
                                      className="border-b border-[var(--border)]/60 last:border-0"
                                    >
                                      <td className="py-3 pr-4 font-medium text-[var(--primary-dark)]">
                                        {apt.appointment_id}
                                      </td>
                                      <td className="py-3 pr-4">
                                        <div className="font-medium text-[var(--text)]">
                                          {apt.patient_name || apt.patient_id}
                                        </div>
                                        <div className="text-xs text-[var(--muted)]">
                                          {apt.patient_phone}
                                        </div>
                                      </td>
                                      <td className="py-3 pr-4">
                                        <div>{apt.doctor_name || apt.doctor_id}</div>
                                        <div className="text-xs text-[var(--muted)]">
                                          {apt.location}
                                        </div>
                                      </td>
                                      <td className="py-3 pr-4 whitespace-nowrap">
                                        {apt.date} • {apt.time}
                                      </td>
                                      <td className="py-3">
                                        <span
                                          className={clsx(
                                            'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                            apt.status === 'BOOKED'
                                              ? 'bg-[var(--success)]/15 text-emerald-700'
                                              : 'bg-[var(--error)]/12 text-red-700'
                                          )}
                                        >
                                          {apt.status}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </section>
                      </div>
                    )}

                    {/* Doctors & Schedules Tab */}
                    {activeTab === 'doctors' && (
                      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-sm">
                            <thead>
                              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
                                <th className="py-2 pr-4">Doctor</th>
                                <th className="py-2 pr-4">Speciality</th>
                                <th className="py-2 pr-4">Location</th>
                                <th className="py-2 pr-4">Schedules</th>
                                <th className="py-2 pr-4">Status</th>
                                <th className="py-2 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.doctors.map((doc) => {
                                const docSchedules = dashboard.schedules.filter(
                                  (s) => s.doctor_id === doc.doctor_id
                                );
                                return (
                                  <tr
                                    key={doc.doctor_id}
                                    className="border-b border-[var(--border)]/60 last:border-0"
                                  >
                                    <td className="py-3 pr-4">
                                      <div className="font-medium text-[var(--text)]">
                                        {doc.name}
                                      </div>
                                      <div className="text-xs text-[var(--muted)]">
                                        {doc.doctor_id} • {doc.experience_years} yrs
                                      </div>
                                    </td>
                                    <td className="py-3 pr-4">{doc.speciality}</td>
                                    <td className="py-3 pr-4">{doc.location}</td>
                                    <td className="py-3 pr-4 text-xs text-[var(--muted)]">
                                      {docSchedules.length} days configured
                                    </td>
                                    <td className="py-3 pr-4">
                                      <span
                                        className={clsx(
                                          'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                          doc.status === 'ACTIVE'
                                            ? 'bg-[var(--success)]/15 text-emerald-700'
                                            : 'bg-[var(--muted)]/15 text-[var(--muted)]'
                                        )}
                                      >
                                        {doc.status}
                                      </span>
                                    </td>
                                    <td className="py-3 text-right">
                                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingDoctor(doc);
                                            setDoctorModalOpen(true);
                                          }}
                                          className="inline-flex items-center gap-1 rounded-[12px] border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--primary)]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setScheduleDoctor(doc)}
                                          className="inline-flex items-center gap-1 rounded-[12px] border border-[var(--primary)]/30 bg-[var(--primary)]/8 px-2.5 py-1 text-xs font-medium text-[var(--primary-dark)] hover:bg-[var(--primary)]/15"
                                        >
                                          <CalendarClock className="h-3.5 w-3.5" />
                                          Schedule
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busyRowId === doc.doctor_id}
                                          onClick={() =>
                                            void handleToggleDoctorStatus(doc)
                                          }
                                          className="rounded-[12px] border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-50"
                                        >
                                          {doc.status === 'ACTIVE'
                                            ? 'Deactivate'
                                            : 'Activate'}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </section>
                    )}

                    {/* Appointments Tab */}
                    {activeTab === 'appointments' && (
                      <section className="space-y-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <input
                            type="text"
                            value={aptSearch}
                            onChange={(e) => setAptSearch(e.target.value)}
                            placeholder="Search ID, patient, phone, or doctor..."
                            className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none sm:max-w-xs"
                          />
                          <div className="flex gap-1.5">
                            {(['ALL', 'BOOKED', 'CANCELLED'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setAptStatusFilter(st)}
                                className={clsx(
                                  'rounded-[12px] px-3 py-1.5 text-xs font-medium',
                                  aptStatusFilter === st
                                    ? 'bg-[var(--primary-dark)] text-white'
                                    : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted)]'
                                )}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                        {filteredAppointments.length === 0 ? (
                          <p className="py-8 text-center text-sm text-[var(--muted)]">
                            No matching appointments found.
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                              <thead>
                                <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
                                  <th className="py-2 pr-4">ID</th>
                                  <th className="py-2 pr-4">Patient</th>
                                  <th className="py-2 pr-4">Doctor</th>
                                  <th className="py-2 pr-4">Date & Time</th>
                                  <th className="py-2 pr-4">Status</th>
                                  <th className="py-2 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredAppointments.map((apt) => (
                                  <tr
                                    key={apt.appointment_id}
                                    className="border-b border-[var(--border)]/60 last:border-0"
                                  >
                                    <td className="py-3 pr-4 font-semibold text-[var(--primary-dark)]">
                                      {apt.appointment_id}
                                    </td>
                                    <td className="py-3 pr-4">
                                      <div className="font-medium text-[var(--text)]">
                                        {apt.patient_name || apt.patient_id}
                                      </div>
                                      <div className="text-xs text-[var(--muted)]">
                                        {apt.patient_phone}
                                      </div>
                                    </td>
                                    <td className="py-3 pr-4">
                                      <div>{apt.doctor_name || apt.doctor_id}</div>
                                      <div className="text-xs text-[var(--muted)]">
                                        {apt.speciality} • {apt.location}
                                      </div>
                                    </td>
                                    <td className="py-3 pr-4 whitespace-nowrap">
                                      {apt.date} • {apt.time}
                                    </td>
                                    <td className="py-3 pr-4">
                                      <span
                                        className={clsx(
                                          'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                          apt.status === 'BOOKED'
                                            ? 'bg-[var(--success)]/15 text-emerald-700'
                                            : 'bg-[var(--error)]/12 text-red-700'
                                        )}
                                      >
                                        {apt.status}
                                      </span>
                                    </td>
                                    <td className="py-3 text-right">
                                      {apt.status === 'BOOKED' ? (
                                        <button
                                          type="button"
                                          disabled={busyRowId === apt.appointment_id}
                                          onClick={() =>
                                            void handleAppointmentStatus(
                                              apt.appointment_id,
                                              'CANCELLED'
                                            )
                                          }
                                          className="rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-3 py-1 text-xs font-medium text-red-700 hover:bg-[var(--error)]/15 disabled:opacity-50"
                                        >
                                          Mark Cancelled
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={busyRowId === apt.appointment_id}
                                          onClick={() =>
                                            void handleAppointmentStatus(
                                              apt.appointment_id,
                                              'BOOKED'
                                            )
                                          }
                                          className="rounded-[12px] border border-[var(--primary)]/30 bg-[var(--primary)]/8 px-3 py-1 text-xs font-medium text-[var(--primary-dark)] hover:bg-[var(--primary)]/15 disabled:opacity-50"
                                        >
                                          Restore Booked
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>
                    )}
                  </>
                )
              )}
            </div>
          </div>
        )}
      </main>

      {doctorModalOpen && dashboard && (
        <DoctorFormModal
          key={editingDoctor?.doctor_id || 'new-doctor'}
          doctor={editingDoctor}
          departments={dashboard.departments}
          onClose={() => {
            setDoctorModalOpen(false);
            setEditingDoctor(null);
          }}
          onSubmit={handleSaveDoctor}
        />
      )}

      {scheduleDoctor && dashboard && (
        <ScheduleModal
          key={scheduleDoctor.doctor_id}
          doctor={scheduleDoctor}
          existingSchedules={dashboard.schedules.filter(
            (s) => s.doctor_id === scheduleDoctor.doctor_id
          )}
          onClose={() => setScheduleDoctor(null)}
          onSave={handleSaveSchedule}
        />
      )}
    </div>
  );
}

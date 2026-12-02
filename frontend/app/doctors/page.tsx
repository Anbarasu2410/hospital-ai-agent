'use client';

import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AppointmentCard from '@/components/AppointmentCard';
import DoctorCard from '@/components/DoctorCard';
import Navbar from '@/components/Navbar';
import SlotSelector from '@/components/SlotSelector';
import {
  ApiError,
  bookAppointment,
  fetchDoctors,
  fetchDoctorSlots,
  registerPatient,
} from '@/services/api';
import type { Appointment, Doctor, SlotAvailability } from '@/types/hospital';

function getNextWeekdayDate(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  while (dt.getDay() === 0 || dt.getDay() === 6) {
    dt.setDate(dt.getDate() + 1);
  }
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [specialityFilter, setSpecialityFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // Slot & quick-booking panel state
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState<SlotAvailability | null>(null);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [reason, setReason] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookedAppointment, setBookedAppointment] = useState<Appointment | null>(
    null
  );

  const loadDoctors = useCallback(async () => {
    setIsLoadingDoctors(true);
    setDoctorsError(null);
    try {
      const list = await fetchDoctors();
      setDoctors(list);
    } catch (err) {
      setDoctorsError(
        err instanceof ApiError ? err.message : 'Failed to load doctors.'
      );
    } finally {
      setIsLoadingDoctors(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDoctors()
      .then((list) => {
        if (!active) return;
        setDoctors(list);
        setDoctorsError(null);
      })
      .catch((err) => {
        if (!active) return;
        setDoctorsError(
          err instanceof ApiError ? err.message : 'Failed to load doctors.'
        );
      })
      .finally(() => {
        if (active) setIsLoadingDoctors(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const specialities = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.speciality))).sort(),
    [doctors]
  );

  const locations = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.location))).sort(),
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (specialityFilter && doc.speciality !== specialityFilter) return false;
      if (locationFilter && doc.location !== locationFilter) return false;
      if (q) {
        const hay = `${doc.name} ${doc.speciality} ${doc.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [doctors, specialityFilter, locationFilter, searchQuery]);

  async function loadSlotsForDoctor(doctor: Doctor, date: string) {
    setIsLoadingSlots(true);
    setSlotsError(null);
    setSlots(null);
    setSelectedTime(null);
    setBookingError(null);
    try {
      const data = await fetchDoctorSlots(doctor.doctor_id, date);
      setSlots(data);
    } catch (err) {
      setSlotsError(
        err instanceof ApiError ? err.message : 'Failed to load available slots.'
      );
    } finally {
      setIsLoadingSlots(false);
    }
  }

  function handleSelectDoctor(doctor: Doctor) {
    const defaultDate = selectedDate || getNextWeekdayDate();
    setSelectedDoctor(doctor);
    setSelectedDate(defaultDate);
    setBookedAppointment(null);
    void loadSlotsForDoctor(doctor, defaultDate);
  }

  function handleDateChange(nextDate: string) {
    setSelectedDate(nextDate);
    setBookedAppointment(null);
    if (selectedDoctor && nextDate) {
      void loadSlotsForDoctor(selectedDoctor, nextDate);
    }
  }

  async function handleConfirmBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedDoctor || !selectedDate || !selectedTime || isBooking) return;

    setBookingError(null);
    setIsBooking(true);

    try {
      const { patient } = await registerPatient({
        name: patientName.trim(),
        phone: patientPhone.trim(),
      });
      const apt = await bookAppointment({
        patientId: patient.patient_id,
        doctorId: selectedDoctor.doctor_id,
        date: selectedDate,
        time: selectedTime,
        reason: reason.trim() || undefined,
      });
      setBookedAppointment(apt);
      setSelectedTime(null);
      await loadSlotsForDoctor(selectedDoctor, selectedDate);
    } catch (err) {
      setBookingError(
        err instanceof ApiError
          ? err.message
          : 'Unable to complete booking. Please try again.'
      );
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)] sm:text-[28px] sm:leading-9">
              Find a Doctor
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)] sm:text-base">
              Browse specialists across branches, inspect real-time slots, or book with our AI assistant.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            Book via AI Chat
          </Link>
        </div>

        {/* Filters */}
        <section
          aria-label="Filter doctors"
          className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:grid-cols-3"
        >
          <div>
            <label
              htmlFor="doctor-search"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Search name, speciality, or city
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                id="doctor-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Arvind, Cardiology, Madurai"
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] py-2 pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="speciality-filter"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Speciality
            </label>
            <select
              id="speciality-filter"
              value={specialityFilter}
              onChange={(e) => setSpecialityFilter(e.target.value)}
              className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
            >
              <option value="">All Specialities</option>
              {specialities.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="location-filter"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Location
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--secondary)]"
                aria-hidden="true"
              />
              <select
                id="location-filter"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--background)] py-2 pl-9 pr-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              >
                <option value="">All Locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Loading State */}
        {isLoadingDoctors && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="h-5 w-2/3 rounded bg-[var(--border)]" />
                <div className="mt-3 h-4 w-1/3 rounded bg-[var(--border)]" />
                <div className="mt-6 h-4 w-1/2 rounded bg-[var(--border)]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoadingDoctors && doctorsError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[var(--error)]/30 bg-[var(--error)]/8 p-4 text-sm text-red-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{doctorsError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadDoctors()}
              className="rounded-[12px] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--text)] shadow-xs hover:bg-[var(--background)]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoadingDoctors && !doctorsError && filteredDoctors.length === 0 && (
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
            <p className="text-base font-medium text-[var(--text)]">
              No doctors match your selected filters.
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Try clearing the speciality or location filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSpecialityFilter('');
                setLocationFilter('');
              }}
              className="mt-4 rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)]"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Doctors Grid */}
        {!isLoadingDoctors && !doctorsError && filteredDoctors.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doctor) => (
              <DoctorCard
                key={doctor.doctor_id}
                doctor={doctor}
                onSelectDoctor={handleSelectDoctor}
              />
            ))}
          </div>
        )}

        {/* Selected Doctor Slot & Booking Panel */}
        {selectedDoctor && (
          <section
            aria-label="Check doctor slots"
            className="space-y-4 rounded-[16px] border border-[var(--primary)]/30 bg-[var(--surface)] p-4 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text)]">
                  Available Slots — {selectedDoctor.name}
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  {selectedDoctor.speciality} • {selectedDoctor.location}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close slot panel"
                onClick={() => {
                  setSelectedDoctor(null);
                  setSlots(null);
                  setSelectedTime(null);
                  setBookedAppointment(null);
                }}
                className="rounded-[12px] p-1.5 text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label
                  htmlFor="slot-date-picker"
                  className="mb-1 block text-xs font-medium text-[var(--muted)]"
                >
                  Select Date
                </label>
                <input
                  id="slot-date-picker"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </div>
              <p className="text-xs text-[var(--muted)]">
                Weekday schedules (Mon–Fri). Live sheet sync takes ~1–2s.
              </p>
            </div>

            {isLoadingSlots && (
              <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                <span>Checking live slots from hospital schedule...</span>
              </div>
            )}

            {slotsError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-[12px] border border-[var(--error)]/30 bg-[var(--error)]/8 px-3 py-2 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{slotsError}</span>
              </div>
            )}

            {!isLoadingSlots && slots && (
              <SlotSelector
                slots={slots}
                onSelectSlot={(time) => {
                  setSelectedTime(time);
                  setBookingError(null);
                  setBookedAppointment(null);
                }}
                disabled={isBooking}
              />
            )}

            {/* Quick Booking Confirmation Form */}
            {selectedTime && (
              <form
                onSubmit={handleConfirmBooking}
                className="space-y-4 rounded-[16px] border border-[var(--border)] bg-[var(--background)] p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                  <CalendarCheck
                    className="h-4 w-4 text-[var(--primary-dark)]"
                    aria-hidden="true"
                  />
                  <span>
                    Confirm Booking: {selectedDate} at {selectedTime}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="quick-name"
                      className="mb-1 block text-xs font-medium text-[var(--muted)]"
                    >
                      Patient Full Name *
                    </label>
                    <input
                      id="quick-name"
                      type="text"
                      required
                      minLength={2}
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Anitha Raman"
                      className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-phone"
                      className="mb-1 block text-xs font-medium text-[var(--muted)]"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="quick-phone"
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-reason"
                      className="mb-1 block text-xs font-medium text-[var(--muted)]"
                    >
                      Reason (Optional)
                    </label>
                    <input
                      id="quick-reason"
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Routine consultation"
                      className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    />
                  </div>
                </div>

                {bookingError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 text-sm text-red-700"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isBooking}
                    onClick={() => setSelectedTime(null)}
                    className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isBooking}
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[var(--primary)] disabled:opacity-50"
                  >
                    {isBooking && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isBooking ? 'Saving to Google Sheet...' : 'Confirm & Book'}
                  </button>
                </div>
              </form>
            )}

            {bookedAppointment && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Appointment confirmed and saved to the hospital schedule!
                  </span>
                </div>
                <AppointmentCard appointment={bookedAppointment} />
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

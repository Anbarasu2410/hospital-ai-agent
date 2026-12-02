import * as appointmentRepository from '../../database/repositories/appointmentRepository.js';
import * as doctorRepository from '../../database/repositories/doctorRepository.js';
import * as scheduleRepository from '../../database/repositories/scheduleRepository.js';
import { AppError } from '../../middleware/errorHandler.js';
import { isValidIsoDate } from '../../middleware/validation.js';

export function getUtcDayOfWeek(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function todayLocalDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatMinutes(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function generateTimeSlots(startTime, endTime, slotMinutes) {
  const start = parseMinutes(startTime);
  const end = parseMinutes(endTime);
  const step = Number(slotMinutes);

  if (Number.isNaN(start) || Number.isNaN(end) || !step || step <= 0) {
    return [];
  }

  const slots = [];
  for (let current = start; current + step <= end; current += step) {
    slots.push(formatMinutes(current));
  }
  return slots;
}

export async function getAvailableSlots(doctorId, date) {
  if (!isValidIsoDate(date)) {
    throw new AppError(400, 'INVALID_INPUT', 'date must be a valid YYYY-MM-DD date');
  }

  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) {
    throw new AppError(404, 'DOCTOR_NOT_FOUND', `Doctor ${doctorId} not found`);
  }

  const dayOfWeek = getUtcDayOfWeek(date);

  if (doctor.status !== 'ACTIVE' || date < todayLocalDate()) {
    return {
      doctor_id: doctor.doctor_id,
      doctor_name: doctor.name,
      speciality: doctor.speciality,
      location: doctor.location,
      date,
      day_of_week: dayOfWeek,
      all_slots: [],
      booked_slots: [],
      available_slots: [],
    };
  }

  const [schedules, bookedAppointments] = await Promise.all([
    scheduleRepository.findByDoctorAndDay(doctorId, dayOfWeek),
    appointmentRepository.findBookedByDoctorAndDate(doctorId, date),
  ]);

  const slotSet = new Set();
  for (const sched of schedules) {
    const generated = generateTimeSlots(
      sched.start_time,
      sched.end_time,
      sched.slot_minutes
    );
    for (const slot of generated) {
      slotSet.add(slot);
    }
  }

  const allSlots = Array.from(slotSet).sort();
  const bookedSet = new Set(bookedAppointments.map((a) => a.time));
  const availableSlots = allSlots.filter((slot) => !bookedSet.has(slot));

  return {
    doctor_id: doctor.doctor_id,
    doctor_name: doctor.name,
    speciality: doctor.speciality,
    location: doctor.location,
    date,
    day_of_week: dayOfWeek,
    all_slots: allSlots,
    booked_slots: Array.from(bookedSet).sort(),
    available_slots: availableSlots,
  };
}

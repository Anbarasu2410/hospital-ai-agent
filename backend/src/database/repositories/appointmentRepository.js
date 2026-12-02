import { writeMutex } from '../mutex.js';
import { normalizeSheetDate, normalizeSheetTime } from '../sheetFormat.js';
import {
  appendUniqueRow,
  ensureHeaders as ensureSheetHeaders,
  listRows,
  updateRow,
} from '../sheetsClient.js';

export const TAB_NAME = 'Appointments';
export const HEADERS = [
  'appointment_id',
  'patient_id',
  'doctor_id',
  'date',
  'time',
  'reason',
  'status',
  'created_at',
  'updated_at',
];

function mapAppointment(row) {
  return {
    appointment_id: String(row.appointment_id || '').trim(),
    patient_id: String(row.patient_id || '').trim(),
    doctor_id: String(row.doctor_id || '').trim(),
    date: normalizeSheetDate(row.date),
    time: normalizeSheetTime(row.time),
    reason: String(row.reason || '').trim(),
    status: String(row.status || 'BOOKED').trim().toUpperCase(),
    created_at: String(row.created_at || '').trim(),
    updated_at: String(row.updated_at || '').trim(),
  };
}

export async function ensureHeaders() {
  return ensureSheetHeaders(TAB_NAME, HEADERS);
}

/**
 * Always reads fresh rows from Google Sheets (never cached)
 * so slot availability checks see the latest bookings.
 */
export async function findAll() {
  const rows = await listRows(TAB_NAME);
  return rows
    .map(mapAppointment)
    .filter((apt) => apt.appointment_id.length > 0);
}

export async function findById(appointmentId) {
  const appointments = await findAll();
  return appointments.find((a) => a.appointment_id === appointmentId) || null;
}

export async function findByPatientId(patientId) {
  const appointments = await findAll();
  return appointments.filter((a) => a.patient_id === patientId);
}

export async function findBookedByDoctorAndDate(doctorId, date) {
  const appointments = await findAll();
  return appointments.filter(
    (a) =>
      a.doctor_id === doctorId &&
      a.date === date &&
      a.status === 'BOOKED'
  );
}

export function withWriteLock(fn) {
  return writeMutex.runExclusive(fn);
}

export async function createUnique(appointment) {
  const now = new Date().toISOString();
  const row = {
    appointment_id: String(appointment.appointment_id).trim(),
    patient_id: String(appointment.patient_id).trim(),
    doctor_id: String(appointment.doctor_id).trim(),
    date: String(appointment.date).trim(),
    time: String(appointment.time).trim(),
    reason: String(appointment.reason || '').trim(),
    status: 'BOOKED',
    created_at: String(appointment.created_at || now),
    updated_at: String(appointment.updated_at || now),
  };

  // Atomic conflict guard on the sheet side
  await appendUniqueRow(TAB_NAME, row, {
    doctor_id: row.doctor_id,
    date: row.date,
    time: row.time,
    status: 'BOOKED',
  });

  return mapAppointment(row);
}

export async function updateStatus(appointmentId, status, updatedAt = new Date().toISOString()) {
  const cleanStatus = String(status).trim().toUpperCase();
  await updateRow(TAB_NAME, 'appointment_id', appointmentId, {
    status: cleanStatus,
    updated_at: String(updatedAt),
  });
  return findById(appointmentId);
}

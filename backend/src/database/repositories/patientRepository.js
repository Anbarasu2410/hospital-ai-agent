import { writeMutex } from '../mutex.js';
import {
  appendRow,
  ensureHeaders as ensureSheetHeaders,
  listRows,
} from '../sheetsClient.js';

export const TAB_NAME = 'Patients';
export const HEADERS = ['patient_id', 'name', 'phone', 'age', 'created_at'];

function normalizePhone(phone) {
  return String(phone || '').replace(/[\s\-()]/g, '').trim();
}

function mapPatient(row) {
  const rawAge = String(row.age || '').trim();
  return {
    patient_id: String(row.patient_id || '').trim(),
    name: String(row.name || '').trim(),
    phone: String(row.phone || '').trim(),
    age: rawAge ? Number.parseInt(rawAge, 10) : null,
    created_at: String(row.created_at || '').trim(),
  };
}

export async function ensureHeaders() {
  return ensureSheetHeaders(TAB_NAME, HEADERS);
}

export async function findAll() {
  const rows = await listRows(TAB_NAME);
  return rows
    .map(mapPatient)
    .filter((p) => p.patient_id.length > 0);
}

export async function findById(patientId) {
  const patients = await findAll();
  return patients.find((p) => p.patient_id === patientId) || null;
}

export async function findByPhone(phone) {
  const target = normalizePhone(phone);
  if (!target) return null;
  const patients = await findAll();
  return patients.find((p) => normalizePhone(p.phone) === target) || null;
}

export function withWriteLock(fn) {
  return writeMutex.runExclusive(fn);
}

export async function createUnlocked(patient) {
  const row = {
    patient_id: String(patient.patient_id).trim(),
    name: String(patient.name).trim(),
    phone: String(patient.phone).trim(),
    age: patient.age !== undefined && patient.age !== null ? String(patient.age) : '',
    created_at: String(patient.created_at || new Date().toISOString()),
  };

  await appendRow(TAB_NAME, row);
  return mapPatient(row);
}

export async function create(patient) {
  return writeMutex.runExclusive(() => createUnlocked(patient));
}

import { sheetCache } from '../cache.js';
import {
  appendUniqueRow,
  ensureHeaders as ensureSheetHeaders,
  listRows,
  updateRow,
} from '../sheetsClient.js';

export const TAB_NAME = 'Doctors';
export const HEADERS = [
  'doctor_id',
  'name',
  'speciality',
  'location',
  'experience_years',
  'department_id',
  'status',
];
const CACHE_KEY = 'doctors:all';

function mapDoctor(row) {
  return {
    doctor_id: String(row.doctor_id || '').trim(),
    name: String(row.name || '').trim(),
    speciality: String(row.speciality || '').trim(),
    location: String(row.location || '').trim(),
    experience_years: Number.parseInt(row.experience_years, 10) || 0,
    department_id: String(row.department_id || '').trim(),
    status: String(row.status || 'ACTIVE').trim().toUpperCase(),
  };
}

export async function ensureHeaders() {
  return ensureSheetHeaders(TAB_NAME, HEADERS);
}

export async function findAll({ bypassCache = false } = {}) {
  if (!bypassCache) {
    const cached = sheetCache.get(CACHE_KEY);
    if (cached) return cached;
  }

  const rows = await listRows(TAB_NAME);
  const doctors = rows
    .map(mapDoctor)
    .filter((doc) => doc.doctor_id.length > 0);

  sheetCache.set(CACHE_KEY, doctors);
  return doctors;
}

export async function findById(doctorId) {
  const doctors = await findAll();
  return doctors.find((d) => d.doctor_id === doctorId) || null;
}

export async function create(doctor) {
  const row = {
    doctor_id: String(doctor.doctor_id).trim(),
    name: String(doctor.name).trim(),
    speciality: String(doctor.speciality).trim(),
    location: String(doctor.location).trim(),
    experience_years: String(doctor.experience_years ?? 0),
    department_id: String(doctor.department_id).trim(),
    status: String(doctor.status || 'ACTIVE').trim().toUpperCase(),
  };

  await appendUniqueRow(TAB_NAME, row, { doctor_id: row.doctor_id });
  sheetCache.invalidate(CACHE_KEY);
  return mapDoctor(row);
}

export async function update(doctorId, patch) {
  const cleanPatch = {};
  for (const key of HEADERS) {
    if (key !== 'doctor_id' && patch[key] !== undefined) {
      cleanPatch[key] = String(patch[key]).trim();
    }
  }
  await updateRow(TAB_NAME, 'doctor_id', doctorId, cleanPatch);
  sheetCache.invalidate(CACHE_KEY);
  return findById(doctorId);
}

export function invalidateCache() {
  sheetCache.invalidate(CACHE_KEY);
}

import { sheetCache } from '../cache.js';
import { normalizeSheetTime } from '../sheetFormat.js';
import {
  appendUniqueRow,
  ensureHeaders as ensureSheetHeaders,
  listRows,
  updateRow,
} from '../sheetsClient.js';

export const TAB_NAME = 'Schedules';
export const HEADERS = [
  'schedule_id',
  'doctor_id',
  'day_of_week',
  'start_time',
  'end_time',
  'slot_minutes',
];
const CACHE_KEY = 'schedules:all';

function mapSchedule(row) {
  return {
    schedule_id: String(row.schedule_id || '').trim(),
    doctor_id: String(row.doctor_id || '').trim(),
    day_of_week: Number.parseInt(row.day_of_week, 10),
    start_time: normalizeSheetTime(row.start_time),
    end_time: normalizeSheetTime(row.end_time),
    slot_minutes: Number.parseInt(row.slot_minutes, 10) || 30,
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
  const schedules = rows
    .map(mapSchedule)
    .filter((s) => s.schedule_id.length > 0 && !Number.isNaN(s.day_of_week));

  sheetCache.set(CACHE_KEY, schedules);
  return schedules;
}

export async function findByDoctorId(doctorId) {
  const schedules = await findAll();
  return schedules.filter((s) => s.doctor_id === doctorId);
}

export async function findByDoctorAndDay(doctorId, dayOfWeek) {
  const schedules = await findAll();
  return schedules.filter(
    (s) => s.doctor_id === doctorId && s.day_of_week === Number(dayOfWeek)
  );
}

export async function create(schedule) {
  const row = {
    schedule_id: String(schedule.schedule_id).trim(),
    doctor_id: String(schedule.doctor_id).trim(),
    day_of_week: String(schedule.day_of_week),
    start_time: String(schedule.start_time).trim(),
    end_time: String(schedule.end_time).trim(),
    slot_minutes: String(schedule.slot_minutes),
  };

  await appendUniqueRow(TAB_NAME, row, { schedule_id: row.schedule_id });
  sheetCache.invalidate(CACHE_KEY);
  return mapSchedule(row);
}

export async function update(scheduleId, patch) {
  const cleanPatch = {};
  for (const key of HEADERS) {
    if (key !== 'schedule_id' && patch[key] !== undefined) {
      cleanPatch[key] = String(patch[key]).trim();
    }
  }
  await updateRow(TAB_NAME, 'schedule_id', scheduleId, cleanPatch);
  sheetCache.invalidate(CACHE_KEY);
  const all = await findAll({ bypassCache: true });
  return all.find((s) => s.schedule_id === scheduleId) || null;
}

export function invalidateCache() {
  sheetCache.invalidate(CACHE_KEY);
}

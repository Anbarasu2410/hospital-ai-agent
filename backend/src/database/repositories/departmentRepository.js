import { sheetCache } from '../cache.js';
import {
  appendUniqueRow,
  ensureHeaders as ensureSheetHeaders,
  listRows,
} from '../sheetsClient.js';

export const TAB_NAME = 'Departments';
export const HEADERS = ['department_id', 'department_name'];
const CACHE_KEY = 'departments:all';

function mapDepartment(row) {
  return {
    department_id: String(row.department_id || '').trim(),
    department_name: String(row.department_name || '').trim(),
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
  const departments = rows
    .map(mapDepartment)
    .filter((dept) => dept.department_id.length > 0);

  sheetCache.set(CACHE_KEY, departments);
  return departments;
}

export async function findById(departmentId) {
  const departments = await findAll();
  return departments.find((d) => d.department_id === departmentId) || null;
}

export async function create(department) {
  const payload = {
    department_id: String(department.department_id).trim(),
    department_name: String(department.department_name).trim(),
  };
  await appendUniqueRow(TAB_NAME, payload, { department_id: payload.department_id });
  sheetCache.invalidate(CACHE_KEY);
  return payload;
}

export function invalidateCache() {
  sheetCache.invalidate(CACHE_KEY);
}

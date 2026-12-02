export function normalizeSheetTime(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (/^\d{1,2}:\d{2}$/.test(str)) {
    const [h, m] = str.split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  // Google Sheets appendRow can auto-parse "09:00" into 1899-12-30 Date.toString()
  const timeMatch = /\b(\d{2}):(\d{2}):\d{2}\b/.exec(str);
  if (timeMatch) {
    return `${timeMatch[1]}:${timeMatch[2]}`;
  }
  return str;
}

export function normalizeSheetDate(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  // Handle JS Date.toString() if Google Sheets auto-parsed YYYY-MM-DD
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

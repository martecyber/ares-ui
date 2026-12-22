/** The one way dates are written in the UI: 2026-05-18, or 2026-05-18 14:30 in local time. */
type DateInput = string | number | Date | null | undefined;

const pad = (n: number) => String(n).padStart(2, '0');

export function fmtDate(value: DateInput): string {
  if (value === null || value === undefined || value === '') return '—';
  // a plain calendar date has no time zone to convert from
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDateTime(value: DateInput): string {
  const date = fmtDate(value);
  if (date === '—') return date;
  const d = new Date(value as string);
  return `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

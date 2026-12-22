/** Local calendar date as YYYY-MM-DD (not UTC: a workout at 00:30 belongs to that local day). */
export function localDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "2026-12-21" → "MON 21 DEC" (year added if not the current one), or "TODAY". */
export function formatDate(date: string, today: string = localDate(Date.now())): string {
  if (date === today) return 'TODAY';
  const [y, m, d] = date.split('-').map(Number);
  const label = `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]}`;
  return y === Number(today.slice(0, 4)) ? label : `${label} ${y}`;
}

/** "2026-12-14" → "14 DEC" (short, for chart axes). */
export function formatDayMonth(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** ms → "TODAY 15:18" / "MON 21 DEC 09:05" (local time, 24 h). */
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${formatDate(localDate(ms))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

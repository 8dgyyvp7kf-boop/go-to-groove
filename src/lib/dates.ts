import type { DateStr } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateStr(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses YYYY-MM-DD as a local date at noon, so daylight-saving shifts never change the day. */
export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function today(): DateStr {
  return toDateStr(new Date());
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(s: DateStr): number {
  return (parseDate(s).getDay() + 6) % 7;
}

export function daysBetween(a: DateStr, b: DateStr): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

export function nextDays(from: DateStr, count: number): DateStr[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Mon, Dec 7" */
export function formatShort(s: DateStr): string {
  const d = parseDate(s);
  return `${WEEKDAY_SHORT[weekday(s)]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Monday, December 7" */
export function formatLong(s: DateStr): string {
  const d = parseDate(s);
  return `${WEEKDAY_LONG[weekday(s)]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
}

/** "December 7" */
export function formatMonthDay(s: DateStr): string {
  const d = parseDate(s);
  return `${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
}

/** "Mar 29, 2027" */
export function formatWithYear(s: DateStr): string {
  const d = parseDate(s);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function monthYear(s: DateStr): string {
  const d = parseDate(s);
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

/** "21:30" → "9:30 PM" */
export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Late night';

export function timeOfDay(t: string): TimeOfDay {
  const h = Number(t.split(':')[0]);
  if (h >= 5 && h < 12) return 'Morning';
  if (h >= 12 && h < 17) return 'Afternoon';
  if (h >= 17 && h < 21) return 'Evening';
  return 'Late night';
}

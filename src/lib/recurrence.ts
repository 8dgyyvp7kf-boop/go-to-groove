import type { DateStr, EventSeries, Recurrence } from '../types';
import { addDays, formatMonthDay, formatTime, formatWithYear, parseDate, toDateStr, weekday, WEEKDAY_SHORT } from './dates';

const MAX_STEPS = 5000;

/**
 * Every date of a listing between `from` and `to`, inclusive, oldest first.
 * Cancelled dates are left out. A count ("after 10 times") counts from the series start,
 * so dates before `from` still use up the count.
 */
export function datesBetween(series: EventSeries, from: DateStr, to: DateStr): DateStr[] {
  const cancelled = new Set(series.cancelledDates ?? []);
  const all = series.recurrence
    ? seriesDates(series.start, series.recurrence, to)
    : [series.start, ...(series.extraDates ?? [])].sort();
  return all.filter((d) => d >= from && d <= to && !cancelled.has(d));
}

/** All dates of a recurrence from its start up to `to`, before cancellations. */
export function seriesDates(start: DateStr, rule: Recurrence, to: DateStr): DateStr[] {
  const interval = Math.max(1, Math.floor(rule.interval || 1));
  const until = rule.ends.kind === 'date' ? rule.ends.date : null;
  const limit = rule.ends.kind === 'count' ? Math.max(1, rule.ends.count) : Infinity;
  const last = until && until < to ? until : to;
  const out: DateStr[] = [];
  const push = (d: DateStr) => {
    if (d < start || d > last || out.length >= limit) return false;
    out.push(d);
    return true;
  };

  if (rule.freq === 'daily') {
    let d = start;
    for (let i = 0; i < MAX_STEPS && d <= last && out.length < limit; i++, d = addDays(d, interval)) {
      if (rule.skipWeekends && weekday(d) >= 5) continue;
      push(d);
    }
  } else if (rule.freq === 'weekly') {
    const days = [...new Set(rule.weekdays?.length ? rule.weekdays : [weekday(start)])].sort((a, b) => a - b);
    const monday = addDays(start, -weekday(start));
    for (let w = 0; w < MAX_STEPS && out.length < limit; w++) {
      const weekStart = addDays(monday, w * 7 * interval);
      if (weekStart > last) break;
      for (const wd of days) {
        const d = addDays(weekStart, wd);
        if (d >= start && d <= last) push(d);
      }
    }
  } else {
    const s = parseDate(start);
    const month = s.getMonth();
    const day = s.getDate();
    for (let y = s.getFullYear(); out.length < limit && y < s.getFullYear() + MAX_STEPS; y += interval) {
      const d = new Date(y, month, day, 12);
      if (d.getMonth() !== month) continue; // Feb 29 in a year without one
      const ds = toDateStr(d);
      if (ds > last) break;
      push(ds);
    }
  }
  return out;
}

/** "Every 2 weeks on Mon, Thu, 9:30 PM until Mar 29, 2027." */
export function describeRecurrence(start: DateStr, rule: Recurrence, startTime: string): string {
  const n = Math.max(1, rule.interval);
  let s: string;
  if (rule.freq === 'daily') {
    s = (n === 1 ? 'Every day' : `Every ${n} days`) + (rule.skipWeekends ? ', weekdays only' : '');
  } else if (rule.freq === 'yearly') {
    s = (n === 1 ? 'Every year' : `Every ${n} years`) + ` on ${formatMonthDay(start)}`;
  } else {
    const days = (rule.weekdays?.length ? rule.weekdays : [weekday(start)])
      .slice()
      .sort((a, b) => a - b)
      .map((i) => WEEKDAY_SHORT[i]);
    s = (n === 1 ? 'Every week' : `Every ${n} weeks`) + ` on ${days.join(', ')}`;
  }
  const end =
    rule.ends.kind === 'date'
      ? ` until ${formatWithYear(rule.ends.date)}`
      : rule.ends.kind === 'count'
        ? `, ${rule.ends.count} times`
        : ', with no end date';
  return `${s}, ${formatTime(startTime)}${end}.`;
}

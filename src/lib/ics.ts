import type { Occurrence } from '../types';
import { addDays } from './dates';

const stamp = (date: string, time: string) => `${date.replaceAll('-', '')}T${time.replace(':', '')}00`;
const escape = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** A calendar file for one event date, in floating local time. */
export function toIcs(o: Occurrence): string {
  const start = o.series.startTime;
  const end = o.series.endTime ?? start;
  // An end time earlier than the start (such as midnight) means the next day.
  const endDate = end <= start && o.series.endTime ? addDays(o.date, 1) : o.date;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Go to Groove//Prototype//EN',
    'BEGIN:VEVENT',
    `UID:${o.key}@gotogroove.app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${stamp(o.date, start)}`,
    `DTEND:${stamp(endDate, end)}`,
    `SUMMARY:${escape(o.series.title)}`,
    `LOCATION:${escape(o.venue.name)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcs(o: Occurrence) {
  const blob = new Blob([toIcs(o)], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${o.series.id}-${o.date}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

// Spreadsheet upload for organizers: a CSV file with one event per row.
import { CATEGORIES, GENRES, MAX_ORGANIZER_GENRES } from '../data/catalog';
import { toDateStr, weekday } from './dates';
import type { Category, EventSeries, Recurrence, Venue } from '../types';

export const CSV_COLUMNS = ['title', 'category', 'date', 'start_time', 'end_time', 'venue', 'genres', 'repeats', 'repeat_until', 'free', 'price', 'ages', 'ticket_url', 'image_url', 'description'] as const;

export const CSV_TEMPLATE =
  CSV_COLUMNS.join(',') +
  '\n' +
  'Blues Jam,concert,2027-01-07,20:00,23:00,The Blue Room,Blues;Soul & Funk,weekly,2027-06-30,no,$10,21+,https://example.com/tickets,,"Open jam, bring your instrument"\n' +
  'Sunday Yoga,workout,2027-01-10,09:00,10:00,The Blue Room,,none,,yes,,All ages,,,All levels welcome\n';

/** Splits CSV text into rows of cells. Handles quoted cells with commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export interface CsvResult {
  events: EventSeries[];
  problems: string[];
}

const yes = (s: string) => /^(y|yes|true|1|free)$/i.test(s.trim());

/** Spreadsheet dates may be 2027-01-07, 1/7/2027 or 01/07/2027 (month first). */
function readDate(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return check(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return check(+m[3], +m[1], +m[2]);
  return null;
}
function check(y: number, mo: number, d: number): string | null {
  const date = new Date(y, mo - 1, d, 12);
  return date.getMonth() === mo - 1 && date.getDate() === d ? toDateStr(date) : null;
}

/** Times may be 20:00, 8:00 PM or 8pm. */
function readTime(s: string): string | null {
  const m = s.trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = +m[1];
  const min = +(m[2] ?? 0);
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === 'pm' ? 12 : 0);
  }
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** Turns spreadsheet rows into draft-free listings, and lists every problem by row number. */
export function rowsToEvents(rows: string[][], venues: Venue[], organizerId: string): CsvResult {
  const problems: string[] = [];
  if (!rows.length) return { events: [], problems: ['The file is empty.'] };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const col = (name: string) => header.indexOf(name);
  for (const required of ['title', 'category', 'date', 'start_time', 'venue']) {
    if (col(required) < 0) problems.push(`The first row needs a "${required}" column.`);
  }
  if (problems.length) return { events: [], problems };

  const byName = new Map(venues.map((v) => [v.name.trim().toLowerCase(), v]));
  const genreByName = new Map(GENRES.map((g) => [g.toLowerCase(), g]));
  const events: EventSeries[] = [];
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const get = (name: string) => (col(name) >= 0 ? (r[col(name)] ?? '').trim() : '');
    const issues: string[] = [];
    const title = get('title');
    if (!title) issues.push('no title');
    const category = get('category').toLowerCase() as Category;
    if (!CATEGORIES.some((c) => c.id === category)) issues.push(`category "${get('category')}" should be one of ${CATEGORIES.map((c) => c.id).join(', ')}`);
    const date = readDate(get('date'));
    if (!date) issues.push(`date "${get('date')}" should look like 2027-01-31`);
    const start = readTime(get('start_time'));
    if (!start) issues.push(`start time "${get('start_time')}" should look like 20:00`);
    const end = get('end_time') ? readTime(get('end_time')) : undefined;
    if (end === null) issues.push(`end time "${get('end_time')}" should look like 23:00`);
    const venue = byName.get(get('venue').toLowerCase());
    if (!venue) issues.push(`venue "${get('venue')}" isn't one of your venues; add it first`);
    const genreNames = get('genres').split(/[;|]/).map((g) => g.trim()).filter(Boolean);
    const genres = genreNames.map((g) => genreByName.get(g.toLowerCase())).filter((g): g is string => Boolean(g));
    if (genres.length < genreNames.length) issues.push(`unknown genre in "${get('genres')}"`);
    if (genres.length > MAX_ORGANIZER_GENRES) issues.push(`up to ${MAX_ORGANIZER_GENRES} genres`);
    const repeats = (get('repeats') || 'none').toLowerCase();
    let recurrence: Recurrence | undefined;
    if (['daily', 'weekly', 'yearly'].includes(repeats) && date) {
      const until = get('repeat_until') ? readDate(get('repeat_until')) : null;
      if (get('repeat_until') && !until) issues.push(`repeat until "${get('repeat_until')}" should look like 2027-06-30`);
      recurrence = {
        freq: repeats as Recurrence['freq'],
        interval: 1,
        weekdays: repeats === 'weekly' ? [weekday(date)] : undefined,
        ends: until ? { kind: 'date', date: until } : { kind: 'never' },
      };
    } else if (!['none', 'once', ''].includes(repeats)) issues.push(`repeats "${get('repeats')}" should be none, daily, weekly or yearly`);
    const ticketUrl = get('ticket_url');
    if (ticketUrl && !/^https?:\/\//.test(ticketUrl)) issues.push('ticket link should start with https://');
    const imageUrl = get('image_url');
    if (imageUrl && !/^https:\/\/\S+$/.test(imageUrl)) issues.push('image link should start with https://');

    if (issues.length) {
      problems.push(`Row ${line}: ${issues.join('; ')}.`);
      return;
    }
    const free = yes(get('free'));
    events.push({
      id: `csv-${line}`,
      title,
      category,
      genres: category === 'concert' ? genres : [],
      venueId: venue!.id,
      start: date!,
      startTime: start!,
      endTime: end ?? undefined,
      recurrence,
      free,
      price: free ? undefined : get('price') || undefined,
      ages: get('ages') || 'All ages',
      ticketUrl: ticketUrl || undefined,
      imageUrl: imageUrl || undefined,
      description: get('description'),
      organizerId,
      status: 'live',
    });
  });
  return { events, problems };
}


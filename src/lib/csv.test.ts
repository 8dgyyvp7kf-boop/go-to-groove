import { describe, expect, it } from 'vitest';
import { CSV_TEMPLATE, parseCsv, rowsToEvents } from './csv';
import type { Venue } from '../types';

const venues: Venue[] = [{ id: 'v1', name: 'The Blue Room', type: 'Bar & lounge', address: '', dx: 0, dy: 0 }];

describe('parseCsv', () => {
  it('handles quotes, commas, doubled quotes and Windows line endings', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
  });
  it('skips blank lines and a byte-order mark', () => {
    expect(parseCsv('\uFEFFa\n\n,\nb')).toEqual([['a'], ['b']]);
  });
});

describe('rowsToEvents', () => {
  it('reads the template', () => {
    const { events, problems } = rowsToEvents(parseCsv(CSV_TEMPLATE), venues, 'org');
    expect(problems).toEqual([]);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      title: 'Blues Jam',
      category: 'concert',
      genres: ['Blues', 'Soul & Funk'],
      venueId: 'v1',
      start: '2027-01-07',
      startTime: '20:00',
      endTime: '23:00',
      recurrence: { freq: 'weekly', weekdays: [3], ends: { kind: 'date', date: '2027-06-30' } },
      price: '$10',
      ages: '21+',
      free: false,
    });
    expect(events[1]).toMatchObject({ title: 'Sunday Yoga', free: true, recurrence: undefined, genres: [] });
  });

  it('accepts US dates and 12-hour times', () => {
    const rows = parseCsv('title,category,date,start_time,venue\nShow,comedy,1/9/2027,8:30 pm,the blue room');
    expect(rowsToEvents(rows, venues, 'org').events[0]).toMatchObject({ start: '2027-01-09', startTime: '20:30' });
  });

  it('lists every problem with its row number and adds nothing for that row', () => {
    const rows = parseCsv('title,category,date,start_time,venue,genres\n,party,2027-02-30,25:00,Nowhere,Jazz;Rock;Pop;Folk;Blues;Soul & Funk');
    const { events, problems } = rowsToEvents(rows, venues, 'org');
    expect(events).toEqual([]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^Row 2: no title; category "party"/);
    expect(problems[0]).toMatch(/date "2027-02-30"/);
    expect(problems[0]).toMatch(/start time "25:00"/);
    expect(problems[0]).toMatch(/venue "Nowhere"/);
    expect(problems[0]).toMatch(/up to 5 genres/);
  });

  it('needs the key columns', () => {
    expect(rowsToEvents(parseCsv('name,when\nx,y'), venues, 'org').problems[0]).toMatch(/"title" column/);
  });
});

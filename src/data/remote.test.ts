import { describe, expect, it, vi } from 'vitest';
vi.mock('../lib/supabase', () => ({ db: () => { throw new Error('no db in tests'); } }));
import { cleanInstagram, fromSeries, initialsOf, toSeries, type EventRow } from './remote';
import { lastDate } from '../lib/recurrence';

const row: EventRow = {
  id: 'e1', organizer_id: 'o1', venue_id: 'v1', title: 'Jam', category: 'concert', genres: ['Jazz'], extra_types: ['happy_hour'], venue_tags: ['Rooftop bar'],
  start_date: '2027-01-07', start_time: '20:00', end_time: null,
  recurrence: { freq: 'weekly', interval: 1, weekdays: [3], ends: { kind: 'count', count: 3 } },
  extra_dates: [], cancelled_dates: ['2027-01-14'], free: false, price: '$5', ages: '21+',
  ticket_url: null, image_url: null, description: 'Bring an instrument', status: 'live', source: 'organizer',
};

describe('database rows', () => {
  it('round-trip between the database and the app', () => {
    const s = toSeries(row);
    expect(s).toMatchObject({ id: 'e1', venueId: 'v1', start: '2027-01-07', cancelledDates: ['2027-01-14'], endTime: undefined, extraDates: undefined });
    const back = fromSeries(s, 'o1');
    expect(back).toMatchObject({ venue_id: 'v1', start_date: '2027-01-07', cancelled_dates: ['2027-01-14'], end_time: null, price: '$5', last_date: '2027-01-21' });
  });

  it('marks imported listings by source', () => {
    expect(toSeries({ ...row, organizer_id: null, source: 'ticketmaster' }).organizerId).toBe('import:ticketmaster');
  });

  it('drops the price of free events and caps type tags at 5 (music first) and venue tags at 3', () => {
    const s = { ...toSeries(row), free: true, genres: ['a', 'b', 'c', 'd'], extraTypes: ['yoga', 'pilates'] as never, venueTags: ['w', 'x', 'y', 'z'] };
    expect(fromSeries(s, 'o1')).toMatchObject({ price: null, genres: ['a', 'b', 'c', 'd'], extra_types: ['yoga'], venue_tags: ['w', 'x', 'y'] });
    expect(fromSeries(toSeries(row), 'o1')).toMatchObject({ genres: ['Jazz'], extra_types: ['happy_hour'], venue_tags: ['Rooftop bar'] });
  });

  it('makes initials', () => {
    expect(initialsOf('maya lopez')).toBe('ML');
    expect(initialsOf('Cher')).toBe('C');
    expect(initialsOf('  ')).toBe('?');
  });
});

describe('lastDate', () => {
  const base = { start: '2027-01-07' };
  it('is the start or latest extra date for one-off listings', () => {
    expect(lastDate({ ...base, extraDates: ['2027-03-01', '2027-02-01'] })).toBe('2027-03-01');
    expect(lastDate(base)).toBe('2027-01-07');
  });
  it('is null for series with no end, the end date, or the Nth date', () => {
    expect(lastDate({ ...base, recurrence: { freq: 'daily', interval: 1, ends: { kind: 'never' } } })).toBeNull();
    expect(lastDate({ ...base, recurrence: { freq: 'daily', interval: 1, ends: { kind: 'date', date: '2027-05-01' } } })).toBe('2027-05-01');
    expect(lastDate({ ...base, recurrence: { freq: 'yearly', interval: 2, ends: { kind: 'count', count: 3 } } })).toBe('2031-01-07');
  });
});

describe('cleanInstagram', () => {
  it.each([
    ['@Dana.Art', 'dana.art'],
    [' https://www.instagram.com/Dana.Art/?hl=en ', 'dana.art'],
    ['instagram.com/dana.art', 'dana.art'],
    ['', ''],
  ])('%j becomes %j', (typed, expected) => expect(cleanInstagram(typed)).toBe(expected));
});

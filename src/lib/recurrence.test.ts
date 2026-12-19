import { describe, expect, it } from 'vitest';
import { datesBetween, describeRecurrence, seriesDates } from './recurrence';
import type { EventSeries, Recurrence } from '../types';

const never = { kind: 'never' } as const;

describe('seriesDates', () => {
  it('repeats daily, every N days, and can skip weekends', () => {
    expect(seriesDates('2026-12-21', { freq: 'daily', interval: 1, ends: never }, '2026-12-24')).toEqual([
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24',
    ]);
    expect(seriesDates('2026-12-21', { freq: 'daily', interval: 3, ends: never }, '2026-12-31')).toEqual([
      '2026-12-21', '2026-12-24', '2026-12-27', '2026-12-30',
    ]);
    // Fri Dec 25 → skips Sat and Sun
    expect(seriesDates('2026-12-25', { freq: 'daily', interval: 1, skipWeekends: true, ends: never }, '2026-12-29')).toEqual([
      '2026-12-25', '2026-12-28', '2026-12-29',
    ]);
  });

  it('repeats weekly on chosen days, every N weeks', () => {
    // Starts Wed Dec 23; Mon and Thu every 2 weeks
    const rule: Recurrence = { freq: 'weekly', interval: 2, weekdays: [3, 0], ends: never };
    expect(seriesDates('2026-12-23', rule, '2027-01-12')).toEqual(['2026-12-24', '2027-01-04', '2027-01-07']);
  });

  it('defaults a weekly rule to the weekday of the first date', () => {
    expect(seriesDates('2026-12-24', { freq: 'weekly', interval: 1, ends: never }, '2027-01-08')).toEqual([
      '2026-12-24', '2026-12-31', '2027-01-07',
    ]);
  });

  it('repeats yearly and skips Feb 29 in years without one', () => {
    expect(seriesDates('2026-12-19', { freq: 'yearly', interval: 1, ends: never }, '2029-01-01')).toEqual([
      '2026-12-19', '2027-12-19', '2028-12-19',
    ]);
    expect(seriesDates('2028-02-29', { freq: 'yearly', interval: 1, ends: never }, '2033-01-01')).toEqual(['2028-02-29', '2032-02-29']);
  });

  it('stops on an end date or after a number of times', () => {
    expect(seriesDates('2026-12-21', { freq: 'daily', interval: 1, ends: { kind: 'date', date: '2026-12-22' } }, '2027-06-01')).toEqual([
      '2026-12-21', '2026-12-22',
    ]);
    expect(seriesDates('2026-12-21', { freq: 'weekly', interval: 1, weekdays: [1, 3], ends: { kind: 'count', count: 3 } }, '2027-06-01')).toEqual([
      '2026-12-22', '2026-12-24', '2026-12-29',
    ]);
  });
});

describe('datesBetween', () => {
  const series: EventSeries = {
    id: 'jam', title: 'Jam', category: 'concert', genres: [], venueId: 'v', start: '2026-12-24', startTime: '20:00',
    recurrence: { freq: 'weekly', interval: 1, ends: { kind: 'count', count: 4 } },
    cancelledDates: ['2026-12-31'], free: true, ages: 'All ages', description: '', organizerId: 'o', status: 'live',
  };

  it('leaves out cancelled dates, and counts dates before the window', () => {
    expect(datesBetween(series, '2026-12-25', '2027-12-31')).toEqual(['2027-01-07', '2027-01-14']);
  });

  it('lists one-off and several-date listings in order', () => {
    const multi = { ...series, recurrence: undefined, cancelledDates: [], start: '2027-01-05', extraDates: ['2027-01-02', '2027-01-09'] };
    expect(datesBetween(multi, '2027-01-03', '2027-01-31')).toEqual(['2027-01-05', '2027-01-09']);
  });
});

describe('describeRecurrence', () => {
  it('reads like a sentence', () => {
    expect(
      describeRecurrence('2026-12-21', { freq: 'weekly', interval: 2, weekdays: [3, 0], ends: { kind: 'date', date: '2027-03-29' } }, '21:30'),
    ).toBe('Every 2 weeks on Mon, Thu, 9:30 PM until Mar 29, 2027.');
    expect(describeRecurrence('2026-12-21', { freq: 'daily', interval: 1, skipWeekends: true, ends: { kind: 'count', count: 10 } }, '07:00')).toBe(
      'Every day, weekdays only, 7:00 AM, 10 times.',
    );
    expect(describeRecurrence('2026-12-19', { freq: 'yearly', interval: 1, ends: never }, '18:00')).toBe(
      'Every year on December 19, 6:00 PM, with no end date.',
    );
  });
});

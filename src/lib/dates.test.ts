import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, formatTime, nextDays, timeOfDay, weekday } from './dates';

describe('dates', () => {
  it('adds days across months, years and daylight-saving changes', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
    expect(addDays('2027-11-07', -1)).toBe('2027-11-06');
  });

  it('numbers weekdays from Monday', () => {
    expect(weekday('2026-12-21')).toBe(0); // Monday
    expect(weekday('2026-12-27')).toBe(6); // Sunday
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-12-19', '2027-01-01')).toBe(13);
    expect(nextDays('2026-12-31', 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
  });

  it('formats times and sorts them into parts of the day', () => {
    expect(formatTime('21:30')).toBe('9:30 PM');
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(timeOfDay('07:00')).toBe('Morning');
    expect(timeOfDay('13:00')).toBe('Afternoon');
    expect(timeOfDay('19:00')).toBe('Evening');
    expect(timeOfDay('23:30')).toBe('Late night');
    expect(timeOfDay('02:00')).toBe('Late night');
  });
});

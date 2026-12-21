import { describe, expect, it, vi } from 'vitest';
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));
vi.mock('../state/store', () => ({ useStore: () => ({}) }));
import { notificationId, plannedReminders } from './reminders';
import type { Occurrence } from '../types';

const occ = (key: string, date: string, time: string) =>
  ({ key, date, series: { title: `Event ${key}`, startTime: time }, venue: { name: 'Hall' }, miles: 1 }) as unknown as Occurrence;

describe('plannedReminders', () => {
  const now = new Date(2026, 11, 19, 12, 0);
  const all: Record<string, Occurrence> = {
    'a@2026-12-19': occ('a', '2026-12-19', '20:00'),
    'b@2026-12-19': occ('b', '2026-12-19', '13:30'),
    'c@2026-12-21': occ('c', '2026-12-21', '09:00'),
    'd@2026-12-22': occ('d', '2026-12-22', '09:00'),
  };
  const lookup = (k: string) => all[k];

  it('schedules going plans before they start, soonest first, and skips the rest', () => {
    const plans = { 'a@2026-12-19': 'going', 'b@2026-12-19': 'going', 'c@2026-12-21': 'going', 'd@2026-12-22': 'interested', 'gone@2026-12-30': 'going' };
    const out = plannedReminders(plans, { 'c@2026-12-21': '1d' }, lookup, now);
    // b starts at 1:30 PM: a 3-hour reminder would be in the past.
    expect(out.map((p) => p.key)).toEqual(['a@2026-12-19', 'c@2026-12-21']);
    expect(out[0].at).toEqual(new Date(2026, 11, 19, 17, 0));
    expect(out[0].body).toBe('In 3 hours at 8:00 PM · Hall');
    expect(out[1].at).toEqual(new Date(2026, 11, 20, 9, 0));
    expect(out[1].body).toMatch(/^Tomorrow/);
  });

  it('respects reminders turned off', () => {
    expect(plannedReminders({ 'a@2026-12-19': 'going' }, { 'a@2026-12-19': 'off' }, lookup, now)).toEqual([]);
  });

  it('gives each event date a stable positive id', () => {
    expect(notificationId('a@2026-12-19')).toBe(notificationId('a@2026-12-19'));
    expect(notificationId('a@2026-12-19')).not.toBe(notificationId('a@2026-12-20'));
    expect(notificationId('x')).toBeGreaterThan(0);
  });
});

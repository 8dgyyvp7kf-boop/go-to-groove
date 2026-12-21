// Reminders before events the person is going to. On the phone apps they're scheduled on the device,
// so they work without a server and even offline. On the web, people use "Add to calendar" instead.
import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useStore } from '../state/store';
import { formatTime, parseDate } from './dates';
import type { Occurrence, Reminder } from '../types';

const BEFORE_MS: Record<Exclude<Reminder, 'off'>, number> = { '1d': 86_400_000, '3h': 3 * 3_600_000, '1h': 3_600_000 };
/** Phones limit how many notifications an app can schedule (iOS: 64). Keep the soonest. */
const MAX_SCHEDULED = 60;

/** When an event date starts, in the device's time zone. */
export function startsAt(o: Pick<Occurrence, 'date' | 'series'>): Date {
  const d = parseDate(o.date);
  const [h, m] = o.series.startTime.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

/** A stable notification number for an event date. */
export function notificationId(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  return Math.abs(h) || 1;
}

export interface Planned {
  id: number;
  at: Date;
  title: string;
  body: string;
  key: string;
}

/** What should be scheduled now: going plans with a reminder, still in the future, soonest first. */
export function plannedReminders(
  plans: Record<string, string>,
  reminders: Record<string, Reminder>,
  occurrence: (key: string) => Occurrence | undefined,
  now = new Date(),
): Planned[] {
  const out: Planned[] = [];
  for (const [key, plan] of Object.entries(plans)) {
    if (plan !== 'going') continue;
    const r = reminders[key] ?? '3h';
    if (r === 'off') continue;
    const o = occurrence(key);
    if (!o) continue;
    const start = startsAt(o);
    const at = new Date(start.getTime() - BEFORE_MS[r]);
    if (at <= now) continue;
    const when = r === '1d' ? 'Tomorrow' : r === '3h' ? 'In 3 hours' : 'In 1 hour';
    out.push({ id: notificationId(key), at, key, title: o.series.title, body: `${when} at ${formatTime(o.series.startTime)} · ${o.venue.name}` });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_SCHEDULED);
}

/** Keeps the phone's scheduled reminders matching the person's plans. */
export function useReminders() {
  const { state, occurrence } = useStore();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const wanted = plannedReminders(state.plans, state.reminders, occurrence);
    let cancelled = false;
    (async () => {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      if (!wanted.length || cancelled) return;
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: wanted.map((w) => ({ id: w.id, title: w.title, body: w.body, schedule: { at: w.at, allowWhileIdle: true }, extra: { key: w.key } })),
      });
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state.plans, state.reminders, occurrence]);

  // Tapping a reminder opens the event.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
      const key = (a.notification.extra as { key?: string } | undefined)?.key;
      if (key) window.location.assign(`${import.meta.env.BASE_URL}event/${encodeURIComponent(key)}`);
    });
    return () => {
      sub.then((s) => s.remove());
    };
  }, []);
}

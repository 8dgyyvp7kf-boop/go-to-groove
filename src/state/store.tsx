import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Category, DateStr, EventSeries, Friend, Occurrence, Plan, Reminder } from '../types';
import { addDays, timeOfDay, today, type TimeOfDay } from '../lib/dates';
import { datesBetween } from '../lib/recurrence';
import { SAMPLE_REQUEST, sampleEvents, sampleFriends, VENUES } from '../data/sample';

export interface Filters {
  /** The days the person wants events on. Empty means the next 7 days. */
  days: DateStr[];
  maxMiles: number;
  /** Empty means every category. */
  categories: Category[];
  /** Applies to concerts. Empty means every genre. */
  genres: string[];
  /** Empty means every venue type. */
  venueTypes: string[];
  /** Empty means any time of day. */
  times: TimeOfDay[];
  query: string;
}

export interface State {
  onboarded: boolean;
  myGenres: string[];
  myTypes: Category[];
  filters: Filters;
  plans: Record<string, Plan>;
  reminders: Record<string, Reminder>;
  sharing: 'private' | 'friends';
  hiddenFromFriends: string[];
  request: 'pending' | 'accepted' | 'declined';
  organizerSignedUp: boolean;
  /** Listings the organizer created in this prototype. */
  createdEvents: EventSeries[];
  /** Organizer changes to sample listings, such as cancelled dates. */
  sampleChanges: Record<string, Partial<EventSeries>>;
  /** Sample dates are relative to this day; a new day re-seeds them. */
  seededOn: DateStr;
}

const STORAGE_KEY = 'go-to-groove/v1';

function initialState(): State {
  const t = today();
  return {
    onboarded: false,
    myGenres: [],
    myTypes: [],
    filters: { days: [t, addDays(t, 1)], maxMiles: 10, categories: [], genres: [], venueTypes: [], times: [], query: '' },
    plans: {},
    reminders: {},
    sharing: 'friends',
    hiddenFromFriends: [],
    request: 'pending',
    organizerSignedUp: false,
    createdEvents: [],
    sampleChanges: {},
    seededOn: t,
  };
}

function load(): State {
  const fresh = initialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const saved = { ...fresh, ...(JSON.parse(raw) as Partial<State>) };
    if (saved.seededOn !== fresh.seededOn) {
      // Sample dates moved: keep the person's own choices, drop what pointed at old sample dates.
      return { ...saved, seededOn: fresh.seededOn, sampleChanges: {}, filters: { ...saved.filters, days: fresh.filters.days } };
    }
    return saved;
  } catch {
    return fresh;
  }
}

interface Store {
  state: State;
  update: (fn: (s: State) => State) => void;
  reset: () => void;
  events: EventSeries[];
  /** Every date of every live listing between two days. */
  occurrencesBetween: (from: DateStr, to: DateStr, opts?: { includeAll?: boolean }) => Occurrence[];
  /** One date of a listing, from its key. */
  occurrence: (key: string) => Occurrence | undefined;
}

const StoreContext = createContext<Store | null>(null);

export function venueById(id: string) {
  return VENUES.find((v) => v.id === id) ?? VENUES[0];
}

export const occurrenceKey = (seriesId: string, date: DateStr) => `${seriesId}@${date}`;

export function parseKey(key: string): { seriesId: string; date: DateStr } {
  const at = key.lastIndexOf('@');
  return { seriesId: key.slice(0, at), date: key.slice(at + 1) };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => setState(fn), []);
  const reset = useCallback(() => setState(initialState()), []);

  const events = useMemo(() => {
    const samples = sampleEvents().map((e) => ({ ...e, ...(state.sampleChanges[e.id] ?? {}) }));
    return [...samples, ...state.createdEvents];
  }, [state.sampleChanges, state.createdEvents]);

  const build = useCallback((series: EventSeries, date: DateStr): Occurrence => {
    const venue = venueById(series.venueId);
    return { key: occurrenceKey(series.id, date), series, venue, date, miles: Math.hypot(venue.dx, venue.dy) };
  }, []);

  const occurrencesBetween = useCallback(
    (from: DateStr, to: DateStr, opts?: { includeAll?: boolean }) =>
      events
        .filter((e) => opts?.includeAll || e.status === 'live')
        .flatMap((e) => datesBetween(e, from, to).map((d) => build(e, d))),
    [events, build],
  );

  const occurrence = useCallback(
    (key: string) => {
      const { seriesId, date } = parseKey(key);
      const series = events.find((e) => e.id === seriesId);
      return series ? build(series, date) : undefined;
    },
    [events, build],
  );

  const value = useMemo(
    () => ({ state, update, reset, events, occurrencesBetween, occurrence }),
    [state, update, reset, events, occurrencesBetween, occurrence],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** The search on Discover and Map: every filter applied, nearest first, then soonest. */
export function search(store: Store): Occurrence[] {
  const f = store.state.filters;
  const t = today();
  const days = f.days.length ? [...f.days].sort() : [t, addDays(t, 6)];
  const daySet = new Set(f.days);
  const q = f.query.trim().toLowerCase();
  return store
    .occurrencesBetween(days[0], days[days.length - 1])
    .filter((o) => !f.days.length || daySet.has(o.date))
    .filter((o) => o.miles <= f.maxMiles)
    .filter((o) => !f.categories.length || f.categories.includes(o.series.category))
    .filter((o) => !f.genres.length || o.series.category !== 'concert' || o.series.genres.some((g) => f.genres.includes(g)))
    .filter((o) => !f.venueTypes.length || f.venueTypes.includes(o.venue.type))
    .filter((o) => !f.times.length || f.times.includes(timeOfDay(o.series.startTime)))
    .filter(
      (o) =>
        !q ||
        [o.series.title, o.venue.name, o.venue.type, ...o.series.genres].some((s) => s.toLowerCase().includes(q)),
    )
    .sort((a, b) => a.miles - b.miles || a.date.localeCompare(b.date) || a.series.startTime.localeCompare(b.series.startTime));
}

export function friendsList(state: State): Friend[] {
  const friends = sampleFriends();
  if (state.request === 'accepted') {
    const { id, name, initials, color } = SAMPLE_REQUEST;
    friends.unshift({ id, name, initials, color, likes: [], plans: {} });
  }
  return friends;
}

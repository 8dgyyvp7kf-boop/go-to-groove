// The app's state. Two modes:
// - live: a database is configured (see src/lib/config.ts). Real events near the person's location, real accounts.
// - demo: no database. Real Los Angeles listings (src/data/losAngeles.ts); friends and organizer made up.
// Screens use the same store either way.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Category, DateStr, EventSeries, Friend, FriendRequest, Invite, Occurrence, Organizer, Place, PersonFound, Plan, Reminder, Venue } from '../types';
import { addDays, timeOfDay, today, type TimeOfDay } from '../lib/dates';
import { datesBetween } from '../lib/recurrence';
import { relativeMiles } from '../lib/geo';
import { isLive } from '../lib/config';
import { expandCategories } from '../data/catalog';
import { blobToDataUrl, imageProblem, shrinkImage } from '../lib/image';
import { supabase } from '../lib/supabase';
import * as remote from '../data/remote';
import { SAMPLE_ORGANIZER, SAMPLE_REQUEST, sampleFriends } from '../data/sample';
import { LA_CENTER, LA_EVENTS, LA_ORGANIZERS, LA_VENUES } from '../data/losAngeles';

const LA_ORGANIZER_NAMES = new Map(LA_ORGANIZERS.map((o) => [o.id, o.name]));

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
  /** Only free events (the "Free!" button). */
  freeOnly?: boolean;
  /** How results are ordered: by date and time (the default) or by distance. */
  sort?: 'soonest' | 'nearest';
}

export interface State {
  onboarded: boolean;
  /** Preview only: passwords of private events made in this browser. */
  demoPasswords?: Record<string, string>;
  /** Private events this person opened, with the password they entered, so they open again later. */
  unlocked: Record<string, string>;
  myGenres: string[];
  myTypes: Category[];
  filters: Filters;
  /** Where the person searches from. In demo mode, one of the Los Angeles areas (Downtown LA when unset). */
  location: Place | null;
  plans: Record<string, Plan>;
  reminders: Record<string, Reminder>;
  sharing: 'private' | 'friends';
  hiddenFromFriends: string[];
  // Demo mode only below.
  request: 'pending' | 'accepted' | 'declined';
  organizerSignedUp: boolean;
  createdEvents: EventSeries[];
  createdVenues: Venue[];
  sampleChanges: Record<string, Partial<EventSeries>>;
  /** Sample dates are relative to this day; a new day re-seeds them. */
  seededOn: DateStr;
}

const STORAGE_KEY = isLive ? 'go-to-groove/live/v1' : 'go-to-groove/v2';
/** How far around the person live listings are loaded. Filters narrow it further. */
export const LOAD_MILES = 50;
export const LOAD_DAYS = 90;

function initialState(): State {
  const t = today();
  return {
    onboarded: false,
    myGenres: [],
    myTypes: [],
    filters: { days: [t, addDays(t, 1)], maxMiles: 10, categories: [], genres: [], venueTypes: [], times: [], query: '' },
    location: null,
    plans: {},
    reminders: {},
    sharing: 'friends',
    hiddenFromFriends: [],
    request: 'pending',
    organizerSignedUp: false,
    createdEvents: [],
    createdVenues: [],
    unlocked: {},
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
      // A new day: date filters start again from today. In demo mode the sample dates moved too.
      return {
        ...saved,
        seededOn: fresh.seededOn,
        sampleChanges: isLive ? saved.sampleChanges : {},
        filters: { ...saved.filters, days: fresh.filters.days },
      };
    }
    return saved;
  } catch {
    return fresh;
  }
}

export interface Account {
  id: string;
  email: string;
  profile: remote.Profile | null;
}

export interface Store {
  mode: 'live' | 'demo';
  state: State;
  update: (fn: (s: State) => State) => void;
  reset: () => void;
  /** Live mode: the signed-in person, if any. */
  account: Account | null;
  /** Live mode: true while listings near the person load. */
  loading: boolean;
  error: string | null;
  clearError: () => void;
  events: EventSeries[];
  venue: (id: string) => Venue | undefined;
  /** Every date of every listing between two days. Live listings only, unless includeAll. */
  occurrencesBetween: (from: DateStr, to: DateStr, opts?: { includeAll?: boolean }) => Occurrence[];
  /** One date of a listing, from its key. */
  occurrence: (key: string) => Occurrence | undefined;
  setLocation: (p: Place) => void;

  friends: Friend[];
  requests: FriendRequest[];
  sentRequests: FriendRequest[];
  answerRequest: (id: string, accept: boolean) => Promise<void>;
  sendRequest: (handle: string) => Promise<string>;
  /** Finds people by name, exact email, username or Instagram username. */
  searchPeople: (text: string) => Promise<PersonFound[]>;
  removeFriend: (id: string) => Promise<void>;
  blockPerson: (id: string) => Promise<void>;
  /** Makes sure a listing is loaded (for links and QR codes opened from anywhere). */
  ensureEvent: (key: string) => void;
  /** Opens a private event with its password. False when the password is wrong. */
  openPrivate: (seriesId: string, password: string) => Promise<boolean>;
  /** Sets (or with null clears) a private event's password. */
  setEventPassword: (eventId: string, password: string | null) => Promise<void>;
  /** Whether the organizer's private event already has a password. */
  eventHasPassword: (eventId: string) => Promise<boolean>;
  /** Friends' invites to events. */
  invites: Invite[];
  /** Invites friends to one date of an event (by its key). */
  sendInvites: (key: string, friendIds: string[]) => Promise<void>;
  markInvitesSeen: () => Promise<void>;
  dismissInvite: (id: string) => Promise<void>;

  organizer: Organizer | null;
  myVenues: Venue[];
  myEvents: EventSeries[];
  becomeOrganizer: (o: { name: string; role: string; website?: string; verificationMethod: string; verificationNote?: string }) => Promise<void>;
  /** Takes over listings added for an organizer before they joined, with the code from their invitation link. */
  claimOrganizer: (code: string) => Promise<Organizer>;
  /** Takes over an unclaimed organizer's listings from its event page. */
  claimListing: (organizerId: string) => Promise<'verified' | 'claimed'>;
  addVenue: (v: { name: string; type: string; address: string; lat: number; lng: number }) => Promise<Venue>;
  /**
   * Changes a venue's details. A venue the organizer doesn't own (one that came with a listing they claimed)
   * is copied into a venue of their own instead; the returned venue's id says which one to use.
   */
  updateVenue: (id: string, v: { name: string; type: string; address: string; lat: number; lng: number }) => Promise<Venue>;
  /** Venues already on the site that match a name or address, one per place (same name and address). */
  findVenues: (text: string) => Promise<Venue[]>;
  saveEvent: (s: EventSeries, isNew: boolean) => Promise<EventSeries>;
  /** Prepares and stores an event's main image; returns the address to save as its imageUrl. */
  uploadEventImage: (file: File) => Promise<string>;
  /** Uploads (or with null, removes) the signed-in person's profile picture. */
  setProfilePicture: (file: File | null) => Promise<void>;
  /** Uploads (or with null, removes) the organizer's logo or photo. */
  setOrganizerLogo: (file: File | null) => Promise<void>;
  /** Venue, artist or event promoter: shown on event pages as who added the event. */
  setOrganizerRole: (role: string) => Promise<void>;
  saveEvents: (list: EventSeries[]) => Promise<number>;

  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  /** Signs in with an email and the password the person set. */
  signInWithPassword: (email: string, password: string) => Promise<void>;
  /** Sets or changes the signed-in person's password (at least 8 characters). */
  setPassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  saveProfile: (p: Parameters<typeof remote.saveProfile>[1]) => Promise<void>;
  reportEvent: (eventId: string, reason: string) => Promise<void>;
  blockOrganizer: (organizerId: string) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export const occurrenceKey = (seriesId: string, date: DateStr) => `${seriesId}@${date}`;

export function parseKey(key: string): { seriesId: string; date: DateStr } {
  const at = key.lastIndexOf('@');
  return { seriesId: key.slice(0, at), date: key.slice(at + 1) };
}

const DEMO_ORGANIZER: Organizer = { id: SAMPLE_ORGANIZER.id, name: SAMPLE_ORGANIZER.name, role: SAMPLE_ORGANIZER.role, verified: true };

function message(e: unknown): string {
  const text = e instanceof Error ? e.message : '';
  if (!text || /failed to fetch|network|load failed|fetch failed/i.test(text)) return "Can't reach Go to Groove right now. Check your connection and try again.";
  return text;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);
  const [account, setAccount] = useState<Account | null>(null);
  const [remoteEvents, setRemoteEvents] = useState<Map<string, EventSeries>>(new Map());
  const [remoteVenues, setRemoteVenues] = useState<Map<string, Venue>>(new Map());
  const [social, setSocial] = useState<remote.FriendsData>({ friends: [], requests: [], sent: [], invites: [] });
  const [organizer, setOrganizer] = useState<Organizer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => setState(fn), []);
  const reset = useCallback(() => setState(initialState()), []);
  const fail = useCallback((e: unknown) => setError(message(e)), []);

  const merge = useCallback((l: remote.Listings) => {
    setRemoteEvents((m) => {
      const n = new Map(m);
      for (const e of l.events) n.set(e.id, e);
      return n;
    });
    setRemoteVenues((m) => {
      const n = new Map(m);
      for (const v of l.venues) n.set(v.id, v);
      return n;
    });
  }, []);

  // ---------------------------------------------------------------------------
  // Live: account
  // ---------------------------------------------------------------------------

  /** The plans last written to (or read from) the database, so only changes are sent. */
  const synced = useRef<{ plans: Record<string, Plan>; reminders: Record<string, Reminder>; hidden: string[] } | null>(null);
  const userId = account?.id ?? null;

  useEffect(() => {
    if (!supabase) return;
    const set = (u: { id: string; email?: string } | null | undefined) =>
      setAccount((a) => (u ? (a?.id === u.id ? a : { id: u.id, email: u.email ?? '', profile: null }) : null));
    supabase.auth.getSession().then(({ data }) => set(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => set(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadSocial = useCallback(async (id: string) => {
    const s = await remote.friendsData(id);
    setSocial(s);
  }, []);

  const loadOrganizer = useCallback(
    async (id: string) => {
      const o = await remote.myOrganizer(id);
      setOrganizer(o);
      if (o) merge(await remote.organizerListings(o.id));
    },
    [merge],
  );

  // On sign-in: read the profile and plans, and upload anything saved on this device while signed out.
  useEffect(() => {
    if (!userId) {
      synced.current = null;
      setSocial({ friends: [], requests: [], sent: [], invites: [] });
      setOrganizer(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [profile, server] = await Promise.all([remote.myProfile(userId), remote.myPlans(userId)]);
        if (cancelled) return;
        setAccount((a) => (a && a.id === userId ? { ...a, profile } : a));
        const local = stateRef.current;
        const localOnly = Object.keys(local.plans).filter((k) => !(k in server.plans));
        if (localOnly.length) {
          await remote.upsertPlans(
            userId,
            localOnly.map((key) => ({ key, plan: local.plans[key], reminder: local.reminders[key] ?? '3h', hidden: local.hiddenFromFriends.includes(key) })),
          );
        }
        const plans = { ...server.plans, ...Object.fromEntries(localOnly.map((k) => [k, local.plans[k]])) };
        const reminders = { ...server.reminders, ...Object.fromEntries(localOnly.map((k) => [k, local.reminders[k] ?? '3h'])) };
        const hidden = [...new Set([...server.hidden, ...localOnly.filter((k) => local.hiddenFromFriends.includes(k))])];
        synced.current = { plans, reminders, hidden };
        // Genres chosen before signing in are kept if the account has none yet.
        const useLocalTaste = profile.genres.length === 0 && local.myGenres.length > 0;
        if (useLocalTaste) await remote.saveProfile(userId, { genres: local.myGenres, types: local.myTypes });
        setState((s) => ({
          ...s,
          plans,
          reminders,
          hiddenFromFriends: hidden,
          sharing: profile.sharing,
          myGenres: useLocalTaste ? s.myGenres : profile.genres,
          myTypes: useLocalTaste ? s.myTypes : profile.types,
          onboarded: s.onboarded || profile.genres.length > 0,
        }));
        await Promise.all([loadSocial(userId), loadOrganizer(userId)]);
      } catch (e) {
        if (!cancelled) fail(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, loadSocial, loadOrganizer, fail]);

  // Send plan changes to the database.
  useEffect(() => {
    const prev = synced.current;
    if (!userId || !prev) return;
    const hidden = new Set(state.hiddenFromFriends);
    const prevHidden = new Set(prev.hidden);
    const changed = Object.keys(state.plans).filter(
      (k) =>
        prev.plans[k] !== state.plans[k] ||
        (prev.reminders[k] ?? '3h') !== (state.reminders[k] ?? '3h') ||
        prevHidden.has(k) !== hidden.has(k),
    );
    const removed = Object.keys(prev.plans).filter((k) => !(k in state.plans));
    if (!changed.length && !removed.length) return;
    synced.current = { plans: state.plans, reminders: state.reminders, hidden: state.hiddenFromFriends };
    Promise.all([
      remote.upsertPlans(userId, changed.map((key) => ({ key, plan: state.plans[key], reminder: state.reminders[key] ?? '3h', hidden: hidden.has(key) }))),
      remote.deletePlans(userId, removed),
    ]).catch(fail);
  }, [userId, state.plans, state.reminders, state.hiddenFromFriends, fail]);

  // Send sharing and taste changes to the profile.
  const profile = account?.profile;
  useEffect(() => {
    if (!userId || !profile) return;
    const patch: Parameters<typeof remote.saveProfile>[1] = {};
    if (state.sharing !== profile.sharing) patch.sharing = state.sharing;
    if (state.myGenres.join('|') !== profile.genres.join('|')) patch.genres = state.myGenres;
    if (state.myTypes.join('|') !== profile.types.join('|')) patch.types = state.myTypes;
    if (!Object.keys(patch).length) return;
    setAccount((a) => (a?.profile ? { ...a, profile: { ...a.profile, ...patch } as remote.Profile } : a));
    remote.saveProfile(userId, patch).catch(fail);
  }, [userId, profile, state.sharing, state.myGenres, state.myTypes, fail]);

  // ---------------------------------------------------------------------------
  // Live: listings
  // ---------------------------------------------------------------------------

  const loc = state.location;
  useEffect(() => {
    if (!isLive || !loc) return;
    let cancelled = false;
    const t = today();
    setLoading(true);
    (async () => {
      try {
        merge(await remote.eventsNear(loc.lat, loc.lng, LOAD_MILES, t, addDays(t, LOAD_DAYS)));
        if (cancelled) return;
        setLoading(false);
        // Imported listings for this area may be stale or missing: refresh them, then load again if anything came in.
        const imported = await remote.refreshImports(loc.lat, loc.lng).catch(() => 0);
        if (imported > 0 && !cancelled) merge(await remote.eventsNear(loc.lat, loc.lng, LOAD_MILES, t, addDays(t, LOAD_DAYS)));
      } catch (e) {
        if (!cancelled) fail(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loc, merge, fail]);

  // Saved events and friends' plans can be outside the area loaded above: fetch those listings by id.
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!isLive) return;
    const keys = [...Object.keys(state.plans), ...social.friends.flatMap((f) => Object.keys(f.plans)), ...social.invites.map((i) => i.key)];
    const missing = [...new Set(keys.map((k) => parseKey(k).seriesId))].filter((id) => !remoteEvents.has(id) && !requested.current.has(id));
    if (!missing.length) return;
    missing.forEach((id) => requested.current.add(id));
    remote.eventsById(missing).then(merge).catch(fail);
  }, [state.plans, social.friends, social.invites, remoteEvents, merge, fail]);

  // ---------------------------------------------------------------------------
  // Listings, either mode
  // ---------------------------------------------------------------------------

  const events = useMemo(() => {
    if (isLive) return [...remoteEvents.values()];
    const samples = LA_EVENTS.map((e) => ({ ...e, organizerName: LA_ORGANIZER_NAMES.get(e.organizerId), ...(state.sampleChanges[e.id] ?? {}) }));
    return [...samples, ...state.createdEvents.map((e) => ({ ...e, ...(state.sampleChanges[e.id] ?? {}) }))];
  }, [remoteEvents, state.sampleChanges, state.createdEvents]);

  const eventIndex = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  const venues = useMemo(() => {
    const out = new Map<string, Venue>();
    if (!isLive) {
      // The website preview: real Los Angeles venues, measured from the chosen area (Downtown LA at first).
      const from = loc ?? LA_CENTER;
      for (const v of LA_VENUES) out.set(v.id, { ...v, ...relativeMiles(from, v) });
      for (const v of state.createdVenues) out.set(v.id, v);
      return out;
    }
    for (const v of remoteVenues.values()) {
      const rel = loc && v.lat !== undefined && v.lng !== undefined ? relativeMiles(loc, { lat: v.lat, lng: v.lng }) : { dx: 0, dy: 0 };
      out.set(v.id, { ...v, ...rel });
    }
    return out;
  }, [remoteVenues, state.createdVenues, loc]);

  const venue = useCallback((id: string) => venues.get(id), [venues]);

  const build = useCallback(
    (series: EventSeries, date: DateStr): Occurrence | undefined => {
      const v = venues.get(series.venueId);
      if (!v) return undefined;
      return { key: occurrenceKey(series.id, date), series, venue: v, date, miles: Math.hypot(v.dx, v.dy) };
    },
    [venues],
  );

  const occurrencesBetween = useCallback(
    (from: DateStr, to: DateStr, opts?: { includeAll?: boolean }) =>
      events
        .filter((e) => opts?.includeAll || e.status === 'live')
        .flatMap((e) => datesBetween(e, from, to).map((d) => build(e, d)))
        .filter((o): o is Occurrence => Boolean(o)),
    [events, build],
  );

  const occurrence = useCallback(
    (key: string) => {
      const { seriesId, date } = parseKey(key);
      const series = eventIndex.get(seriesId);
      return series ? build(series, date) : undefined;
    },
    [eventIndex, build],
  );

  const setLocation = useCallback((p: Place) => setState((s) => ({ ...s, location: p })), []);

  // ---------------------------------------------------------------------------
  // Friends
  // ---------------------------------------------------------------------------

  const friends = useMemo(() => {
    if (isLive) return social.friends;
    const list = sampleFriends();
    if (state.request === 'accepted') {
      const { id, name, initials, color } = SAMPLE_REQUEST;
      list.unshift({ id, name, initials, color, likes: [], plans: {} });
    }
    return list;
  }, [social.friends, state.request]);

  const requests = useMemo<FriendRequest[]>(() => {
    if (isLive) return social.requests;
    return state.request === 'pending' ? [{ ...SAMPLE_REQUEST, handle: 'danik' }] : [];
  }, [social.requests, state.request]);

  const answerRequest = useCallback(
    async (id: string, accept: boolean) => {
      if (!isLive) return setState((s) => ({ ...s, request: accept ? 'accepted' : 'declined' }));
      if (!userId) return;
      await remote.answerFriendRequest(userId, id, accept);
      await loadSocial(userId);
    },
    [userId, loadSocial],
  );

  const sendRequest = useCallback(
    async (handle: string) => {
      if (!isLive) return 'Friend requests work once the app is connected to its database.';
      if (!userId) return 'Sign in to add friends.';
      const msg = await remote.sendFriendRequest(userId, handle);
      await loadSocial(userId);
      return msg;
    },
    [userId, loadSocial],
  );

  const searchPeople = useCallback<Store['searchPeople']>(async (text) => {
    if (!isLive) throw new Error('Finding people works once the app is connected to its database.');
    return remote.searchPeople(text);
  }, []);

  const removeFriend = useCallback(
    async (id: string) => {
      if (!isLive || !userId) return;
      await remote.removeFriend(userId, id);
      await loadSocial(userId);
    },
    [userId, loadSocial],
  );

  const ensureEvent = useCallback<Store['ensureEvent']>(
    (key) => {
      if (!isLive) return;
      const id = parseKey(key).seriesId;
      if (!/^[0-9a-f-]{36}$/i.test(id) || remoteEvents.has(id) || requested.current.has(id)) return;
      requested.current.add(id);
      remote.eventsById([id]).then(merge).catch(fail);
    },
    [remoteEvents, merge, fail],
  );

  const openPrivate = useCallback<Store['openPrivate']>(
    async (seriesId, password) => {
      if (!isLive) {
        const e = state.createdEvents.find((x) => x.id === seriesId);
        const ok = Boolean(e && e.visibility === 'private' && state.demoPasswords?.[seriesId] === password);
        if (ok) setState((s) => ({ ...s, unlocked: { ...s.unlocked, [seriesId]: password } }));
        return ok;
      }
      const found = await remote.openPrivateEvent(seriesId, password);
      if (!found.events.length) return false;
      merge(found);
      setState((s) => ({ ...s, unlocked: { ...s.unlocked, [seriesId]: password } }));
      return true;
    },
    [state.createdEvents, state.demoPasswords, merge],
  );

  // Private events opened before: open them again with the saved password.
  const reopened = useRef(false);
  useEffect(() => {
    if (!isLive || reopened.current) return;
    reopened.current = true;
    for (const [id, pw] of Object.entries(state.unlocked ?? {})) {
      remote.openPrivateEvent(id, pw).then((l) => {
        if (l.events.length) merge(l);
        // A changed password: forget the old one so the person is asked again.
        else setState((s) => {
          const unlocked = { ...s.unlocked };
          delete unlocked[id];
          return { ...s, unlocked };
        });
      }).catch(() => {});
    }
  }, [state.unlocked, merge]);

  const setEventPassword = useCallback<Store['setEventPassword']>(async (eventId, password) => {
    if (!isLive) {
      setState((s) => {
        const demoPasswords = { ...(s.demoPasswords ?? {}) };
        if (password === null) delete demoPasswords[eventId];
        else demoPasswords[eventId] = password;
        return { ...s, demoPasswords };
      });
      return;
    }
    await remote.setEventPassword(eventId, password);
  }, []);

  const eventHasPassword = useCallback<Store['eventHasPassword']>(
    async (eventId) => (isLive ? remote.eventHasPassword(eventId) : Boolean(state.demoPasswords?.[eventId])),
    [state.demoPasswords],
  );

  const sendInvites = useCallback<Store['sendInvites']>(
    async (key, friendIds) => {
      if (!isLive) return; // The preview has no real friends to send to.
      if (!userId) throw new Error('Sign in to invite friends.');
      const { seriesId, date } = parseKey(key);
      await remote.sendInvites(userId, seriesId, date, friendIds);
    },
    [userId],
  );

  const markInvitesSeen = useCallback(async () => {
    const unseen = social.invites.filter((i) => !i.seen).map((i) => i.id);
    if (!isLive || !unseen.length) return;
    setSocial((s) => ({ ...s, invites: s.invites.map((i) => ({ ...i, seen: true })) }));
    await remote.markInvitesSeen(unseen).catch(() => {});
  }, [social.invites]);

  const dismissInvite = useCallback(async (id: string) => {
    if (!isLive) return;
    setSocial((s) => ({ ...s, invites: s.invites.filter((i) => i.id !== id) }));
    await remote.deleteInvite(id);
  }, []);

  const blockPerson = useCallback(
    async (id: string) => {
      if (!isLive || !userId) return;
      await remote.blockPerson(userId, id);
      await loadSocial(userId);
    },
    [userId, loadSocial],
  );

  // ---------------------------------------------------------------------------
  // Organizers
  // ---------------------------------------------------------------------------

  const theOrganizer = isLive ? organizer : state.organizerSignedUp ? DEMO_ORGANIZER : null;
  const myEvents = useMemo(() => (theOrganizer ? events.filter((e) => e.organizerId === theOrganizer.id) : []), [events, theOrganizer]);
  const myVenues = useMemo(() => {
    if (!isLive) return [...venues.values()];
    return theOrganizer ? [...venues.values()].filter((v) => v.organizerId === theOrganizer.id) : [];
  }, [venues, theOrganizer]);

  const becomeOrganizer = useCallback<Store['becomeOrganizer']>(
    async (o) => {
      if (!isLive) return setState((s) => ({ ...s, organizerSignedUp: true }));
      if (!userId) throw new Error('Sign in first.');
      const created = await remote.createOrganizer(userId, o);
      setOrganizer(created);
    },
    [userId],
  );

  const claimOrganizer = useCallback<Store['claimOrganizer']>(
    async (code) => {
      if (!isLive || !userId) throw new Error('Claim links work once the app is connected to its database.');
      const o = await remote.claimOrganizer(code, userId);
      setOrganizer(o);
      merge(await remote.organizerListings(o.id));
      return o;
    },
    [userId, merge],
  );

  const claimListing = useCallback<Store['claimListing']>(
    async (organizerId) => {
      if (!isLive) {
        setState((s) => ({ ...s, organizerSignedUp: true }));
        return 'claimed';
      }
      if (!userId) throw new Error('Sign in to claim these listings.');
      const { organizer: o, result } = await remote.claimListing(organizerId, userId);
      setOrganizer(o);
      merge(await remote.organizerListings(o.id));
      return result;
    },
    [userId, merge],
  );

  const addVenue = useCallback<Store['addVenue']>(
    async (v) => {
      if (!isLive) {
        const made: Venue = { id: `venue-${Date.now().toString(36)}`, name: v.name, type: v.type, address: v.address, dx: 0.3, dy: 0.3, organizerId: SAMPLE_ORGANIZER.id };
        setState((s) => ({ ...s, createdVenues: [...s.createdVenues, made] }));
        return made;
      }
      if (!organizer) throw new Error('Set up your organizer profile first.');
      const made = await remote.addVenue(organizer.id, v);
      merge({ events: [], venues: [made] });
      return made;
    },
    [organizer, merge],
  );

  const updateVenue = useCallback<Store['updateVenue']>(
    async (id, v) => {
      if (!isLive) {
        const mine = state.createdVenues.find((x) => x.id === id);
        if (!mine) return addVenue(v);
        const changed: Venue = { ...mine, name: v.name, type: v.type, address: v.address };
        setState((s) => ({ ...s, createdVenues: s.createdVenues.map((x) => (x.id === id ? changed : x)) }));
        return changed;
      }
      if (!organizer) throw new Error('Set up your organizer profile first.');
      const current = venues.get(id);
      if (current?.organizerId !== organizer.id) return addVenue(v);
      const saved = await remote.updateVenue(id, v);
      merge({ events: [], venues: [saved] });
      return saved;
    },
    [organizer, venues, state.createdVenues, addVenue, merge],
  );

  const findVenues = useCallback<Store['findVenues']>(
    async (text) => {
      const q = text.trim().toLowerCase();
      if (q.length < 2) return [];
      const found = isLive
        ? await remote.findVenues(q)
        : [...venues.values()].filter((v) => v.name.toLowerCase().includes(q) || v.address.toLowerCase().includes(q));
      // Different organizers may have added the same place; show it once.
      const seen = new Set<string>();
      return found
        .filter((v) => {
          const key = `${v.name.trim().toLowerCase()}|${v.address.trim().toLowerCase()}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 6);
    },
    [venues],
  );

  const uploadEventImage = useCallback<Store['uploadEventImage']>(
    async (file) => {
      const problem = imageProblem(file);
      if (problem) throw new Error(problem);
      // The preview keeps a smaller copy in the browser; the live app uploads a full-size one.
      if (!isLive) return blobToDataUrl(await shrinkImage(file, 900, 0.8));
      if (!organizer) throw new Error('Set up your organizer profile first.');
      return remote.uploadEventImage(organizer.id, await shrinkImage(file));
    },
    [organizer],
  );

  /** A square-ish picture, small enough for avatars. */
  const preparePicture = async (file: File) => {
    const problem = imageProblem(file);
    if (problem) throw new Error(problem);
    return shrinkImage(file, 600, 0.85);
  };

  const setProfilePicture = useCallback<Store['setProfilePicture']>(
    async (file) => {
      if (!isLive || !userId) throw new Error('Sign in to add a profile picture.');
      const url = file ? await remote.uploadPicture(`people/${userId}`, await preparePicture(file)) : null;
      await remote.saveProfile(userId, { avatarUrl: url });
      setAccount((a) => (a?.profile ? { ...a, profile: { ...a.profile, avatarUrl: url ?? undefined } } : a));
    },
    [userId],
  );

  const setOrganizerLogo = useCallback<Store['setOrganizerLogo']>(
    async (file) => {
      if (!isLive) throw new Error('Logos can be added once the app is connected to its database.');
      if (!organizer) throw new Error('Set up your organizer profile first.');
      const url = file ? await remote.uploadPicture(`organizers/${organizer.id}`, await preparePicture(file)) : null;
      await remote.setOrganizerLogo(organizer.id, url);
      setOrganizer({ ...organizer, logoUrl: url ?? undefined });
    },
    [organizer],
  );

  const setOrganizerRole = useCallback<Store['setOrganizerRole']>(
    async (role) => {
      if (!isLive || !organizer || organizer.role === role) return;
      await remote.setOrganizerRole(organizer.id, role);
      setOrganizer({ ...organizer, role });
    },
    [organizer],
  );

  const saveEvent = useCallback<Store['saveEvent']>(
    async (s, isNew) => {
      if (!isLive) {
        if (isNew) {
          const made = { ...s, id: `my-${Date.now().toString(36)}`, organizerId: SAMPLE_ORGANIZER.id };
          setState((st) => ({ ...st, createdEvents: [...st.createdEvents, made] }));
          return made;
        }
        setState((st) =>
          st.createdEvents.some((e) => e.id === s.id)
            ? { ...st, createdEvents: st.createdEvents.map((e) => (e.id === s.id ? s : e)) }
            : { ...st, sampleChanges: { ...st.sampleChanges, [s.id]: s } },
        );
        return s;
      }
      if (!organizer) throw new Error('Set up your organizer profile first.');
      const saved = await remote.saveEvent(organizer.id, s, isNew);
      merge({ events: [saved], venues: [] });
      return saved;
    },
    [organizer, merge],
  );

  const saveEvents = useCallback<Store['saveEvents']>(
    async (list) => {
      if (!isLive) {
        const stamp = Date.now().toString(36);
        setState((st) => ({ ...st, createdEvents: [...st.createdEvents, ...list.map((e, i) => ({ ...e, id: `my-${stamp}-${i}`, organizerId: SAMPLE_ORGANIZER.id }))] }));
        return list.length;
      }
      if (!organizer) throw new Error('Set up your organizer profile first.');
      const n = await remote.saveEvents(organizer.id, list);
      merge(await remote.organizerListings(organizer.id));
      return n;
    },
    [organizer, merge],
  );

  // ---------------------------------------------------------------------------
  // Account
  // ---------------------------------------------------------------------------

  const sendCode = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Sign-in needs the database to be connected.');
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    if (e) throw new Error(e.message);
  }, []);

  const verifyCode = useCallback(async (email: string, code: string) => {
    if (!supabase) throw new Error('Sign-in needs the database to be connected.');
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    if (e) throw new Error(e.message.includes('expired') || e.message.includes('invalid') ? 'That code is wrong or has expired.' : e.message);
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Sign-in needs the database to be connected.');
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (e) throw new Error(/invalid login|credentials/i.test(e.message) ? "That email and password don't match. No password yet? Sign in with a code." : e.message);
  }, []);

  const setPassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error('Passwords need the database to be connected.');
    if (password.length < 8) throw new Error('Use at least 8 characters.');
    const { error: e } = await supabase.auth.updateUser({ password });
    if (e) throw new Error(/same/i.test(e.message) ? "That's already your password." : /weak|short/i.test(e.message) ? 'Pick a longer or harder-to-guess password.' : e.message);
  }, []);

  const clearPersonal = useCallback(() => {
    setState((s) => ({ ...initialState(), location: s.location, onboarded: s.onboarded }));
    setRemoteEvents(new Map());
    setRemoteVenues(new Map());
    requested.current.clear();
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    clearPersonal();
  }, [clearPersonal]);

  const deleteAccount = useCallback(async () => {
    if (!supabase) return reset();
    await remote.deleteMyAccount();
    await supabase.auth.signOut();
    clearPersonal();
  }, [clearPersonal, reset]);

  const saveProfile = useCallback<Store['saveProfile']>(
    async (p) => {
      if (!userId) return;
      await remote.saveProfile(userId, p);
      const fresh = await remote.myProfile(userId);
      setAccount((a) => (a ? { ...a, profile: fresh } : a));
    },
    [userId],
  );

  const reportEvent = useCallback(async (eventId: string, reason: string) => {
    if (isLive) await remote.reportEvent(eventId, reason);
  }, []);

  const blockOrganizer = useCallback(
    async (organizerId: string) => {
      if (!isLive) return;
      await remote.blockOrganizer(organizerId);
      setRemoteEvents((m) => new Map([...m].filter(([, e]) => e.organizerId !== organizerId)));
    },
    [],
  );

  const value: Store = {
    mode: isLive ? 'live' : 'demo',
    state,
    update,
    reset,
    account,
    loading,
    error,
    clearError: () => setError(null),
    events,
    venue,
    occurrencesBetween,
    occurrence,
    setLocation,
    friends,
    requests,
    sentRequests: social.sent,
    answerRequest,
    sendRequest,
    searchPeople,
    removeFriend,
    ensureEvent,
    openPrivate,
    setEventPassword,
    eventHasPassword,
    invites: social.invites,
    sendInvites,
    markInvitesSeen,
    dismissInvite,
    blockPerson,
    organizer: theOrganizer,
    myVenues,
    myEvents,
    becomeOrganizer,
    claimOrganizer,
    claimListing,
    addVenue,
    updateVenue,
    findVenues,
    saveEvent,
    uploadEventImage,
    setProfilePicture,
    setOrganizerLogo,
    setOrganizerRole,
    saveEvents,
    sendCode,
    verifyCode,
    signInWithPassword,
    setPassword,
    signOut,
    deleteAccount,
    saveProfile,
    reportEvent,
    blockOrganizer,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/**
 * The search on Discover and Map: every filter applied, soonest first (or nearest first, as the person chose).
 * Typing a name (event, artist, venue or promoter) looks at every upcoming date that's loaded
 * (LOAD_DAYS ahead, up to LOAD_MILES away), soonest first, so all of their events show.
 */
export function search(store: Store): Occurrence[] {
  const f = store.state.filters;
  const t = today();
  const q = f.query.trim().toLowerCase();
  const days = q ? [t, addDays(t, LOAD_DAYS - 1)] : f.days.length ? [...f.days].sort() : [t, addDays(t, 6)];
  const daySet = new Set(f.days);
  const wanted = expandCategories(f.categories);
  const results = store
    .occurrencesBetween(days[0], days[days.length - 1])
    // Private events never appear in search or on the map: only through their link.
    .filter((o) => o.series.visibility !== 'private')
    .filter((o) => q || !f.days.length || daySet.has(o.date))
    .filter((o) => o.miles <= (q ? LOAD_MILES : f.maxMiles))
    .filter((o) => !wanted.length || [o.series.category, ...(o.series.extraTypes ?? [])].some((c) => wanted.includes(c)))
    // Events without music genres only drop out of a genre filter when they're concerts.
    .filter((o) => !f.genres.length || (o.series.category !== 'concert' && !o.series.genres.length) || o.series.genres.some((g) => f.genres.includes(g)))
    .filter((o) => !f.venueTypes.length || [o.venue.type, ...(o.series.venueTags ?? [])].some((v) => f.venueTypes.includes(v)))
    .filter((o) => !f.times.length || f.times.includes(timeOfDay(o.series.startTime)))
    .filter((o) => !f.freeOnly || o.series.free)
    .filter(
      (o) =>
        !q ||
        [o.series.title, o.venue.name, o.venue.address, o.venue.type, o.series.organizerName ?? '', ...o.series.genres, ...(o.series.venueTags ?? [])].some((s) => s.toLowerCase().includes(q)),
    )
    ;
  const soonest = (a: Occurrence, b: Occurrence) => a.date.localeCompare(b.date) || a.series.startTime.localeCompare(b.series.startTime);
  // Soonest first (nearest first among events at the same time), or nearest first (soonest first at the same place).
  return f.sort === 'nearest'
    ? results.sort((a, b) => a.miles - b.miles || soonest(a, b))
    : results.sort((a, b) => soonest(a, b) || a.miles - b.miles);
}

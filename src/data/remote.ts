// Everything the app asks of the database. Rows are turned into the app's own types here,
// so screens never see database column names.
import { db } from '../lib/supabase';
import { lastDate } from '../lib/recurrence';
import { MAX_TYPE_TAGS, MAX_VENUE_TAGS } from './catalog';
import type { Category, DateStr, EventSeries, Friend, FriendRequest, Invite, Organizer, PersonFound, Plan, Recurrence, Reminder, Venue } from '../types';

export interface VenueRow {
  id: string;
  organizer_id: string | null;
  name: string;
  type: string;
  address: string;
  lat: number;
  lng: number;
}

export interface EventRow {
  id: string;
  organizer_id: string | null;
  venue_id: string;
  title: string;
  category: Category;
  genres: string[];
  extra_types: Category[] | null;
  venue_tags: string[] | null;
  start_date: DateStr;
  start_time: string;
  end_time: string | null;
  recurrence: Recurrence | null;
  extra_dates: DateStr[];
  cancelled_dates: DateStr[];
  free: boolean;
  price: string | null;
  ages: string;
  ticket_url: string | null;
  image_url: string | null;
  description: string;
  visibility?: 'public' | 'private';
  status: EventSeries['status'];
  source: string;
}

interface ProfileRow {
  id: string;
  handle: string;
  display_name: string | null;
  color: string;
  genres: string[];
  types: string[];
  sharing: 'private' | 'friends';
  avatar_url: string | null;
  instagram?: string | null;
  discoverable?: boolean;
}

interface PlanRow {
  user_id: string;
  event_id: string;
  date: DateStr;
  plan: Plan;
  reminder: Reminder;
  hidden: boolean;
}

export interface Profile {
  id: string;
  handle: string;
  displayName: string;
  color: string;
  genres: string[];
  types: Category[];
  sharing: 'private' | 'friends';
  avatarUrl?: string;
  /** As typed by the person: nothing checks that it's theirs. */
  instagram?: string;
  /** Whether people can find them by name, email or Instagram. */
  discoverable: boolean;
}

/** A venue with its real position; dx/dy are filled in later from the person's location. */
/** Names that were merged into others: Electronic is now EDM, Club is Dance club, Cocktail bar is Bar & lounge. */
const RENAMED: Record<string, string> = { Electronic: 'EDM', Club: 'Dance club', 'Cocktail bar': 'Bar & lounge' };
const renamed = (list: string[]) => [...new Set(list.map((x) => RENAMED[x] ?? x))];

export function toVenue(r: VenueRow): Venue {
  return { id: r.id, name: r.name, type: RENAMED[r.type] ?? r.type, address: r.address, lat: r.lat, lng: r.lng, dx: 0, dy: 0, organizerId: r.organizer_id };
}

export function toSeries(r: EventRow): EventSeries {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    genres: renamed(r.genres ?? []),
    extraTypes: r.extra_types?.length ? r.extra_types : undefined,
    venueTags: r.venue_tags?.length ? renamed(r.venue_tags) : undefined,
    venueId: r.venue_id,
    start: r.start_date,
    startTime: r.start_time,
    endTime: r.end_time ?? undefined,
    recurrence: r.recurrence ?? undefined,
    extraDates: r.extra_dates?.length ? r.extra_dates : undefined,
    cancelledDates: r.cancelled_dates?.length ? r.cancelled_dates : undefined,
    free: r.free,
    price: r.price ?? undefined,
    ages: r.ages,
    ticketUrl: r.ticket_url ?? undefined,
    imageUrl: r.image_url ?? undefined,
    visibility: r.visibility === 'private' ? 'private' : undefined,
    description: r.description,
    organizerId: r.organizer_id ?? `import:${r.source}`,
    status: r.status,
    source: r.source,
  };
}

/** Up to MAX_TYPE_TAGS music and event-type tags (music first), and up to MAX_VENUE_TAGS venue tags. */
export function limitTags(s: Pick<EventSeries, 'genres' | 'extraTypes' | 'venueTags'>) {
  const genres = s.genres.slice(0, MAX_TYPE_TAGS);
  const extra_types = (s.extraTypes ?? []).slice(0, MAX_TYPE_TAGS - genres.length);
  const venue_tags = (s.venueTags ?? []).slice(0, MAX_VENUE_TAGS);
  return { genres, extra_types, venue_tags };
}

/** The columns an organizer can write. */
export function fromSeries(s: EventSeries, organizerId: string) {
  return {
    organizer_id: organizerId,
    venue_id: s.venueId,
    title: s.title,
    category: s.category,
    ...limitTags(s),
    start_date: s.start,
    start_time: s.startTime,
    end_time: s.endTime || null,
    recurrence: s.recurrence ?? null,
    extra_dates: s.extraDates ?? [],
    cancelled_dates: s.cancelledDates ?? [],
    last_date: lastDate(s),
    free: s.free,
    price: s.free ? null : s.price || null,
    ages: s.ages,
    ticket_url: s.ticketUrl || null,
    image_url: s.imageUrl || null,
    description: s.description,
    status: s.status,
    // Sent only when the organizer chose it, so saving works the same for everyone else.
    ...(s.visibility ? { visibility: s.visibility } : {}),
  };
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase();
}

function toProfile(r: ProfileRow): Profile {
  return {
    id: r.id,
    handle: r.handle,
    displayName: r.display_name || r.handle,
    color: r.color,
    genres: renamed(r.genres ?? []),
    types: (r.types ?? []) as Category[],
    sharing: r.sharing,
    avatarUrl: r.avatar_url ?? undefined,
    instagram: r.instagram ?? undefined,
    discoverable: r.discoverable ?? true,
  };
}

const planKey = (p: Pick<PlanRow, 'event_id' | 'date'>) => `${p.event_id}@${p.date}`;
function splitKey(key: string) {
  const at = key.lastIndexOf('@');
  return { event_id: key.slice(0, at), date: key.slice(at + 1) };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export interface Listings {
  events: EventSeries[];
  venues: Venue[];
}

/** Live listings near a point that can happen between two dates. */
export async function eventsNear(lat: number, lng: number, miles: number, from: DateStr, to: DateStr): Promise<Listings> {
  const rows = check(
    await db().rpc('events_near', { p_lat: lat, p_lng: lng, p_miles: miles, p_from: from, p_to: to }),
  ) as { event: EventRow; venue: VenueRow }[];
  const venues = new Map<string, Venue>();
  for (const r of rows ?? []) venues.set(r.venue.id, toVenue(r.venue));
  return { events: await withOrganizerNames((rows ?? []).map((r) => toSeries(r.event))), venues: [...venues.values()] };
}

/** Adds who listed each event, so people can search by a venue's, artist's or promoter's name. */
async function withOrganizerNames(events: EventSeries[]): Promise<EventSeries[]> {
  const ids = [...new Set(events.map((e) => e.organizerId).filter((id) => !id.startsWith('import:')))];
  if (!ids.length) return events;
  const res = await db().from('organizers').select('id, name').in('id', ids);
  if (res.error) return events; // Names only help search; listings still show without them.
  const names = new Map((res.data as { id: string; name: string }[]).map((o) => [o.id, o.name]));
  return events.map((e) => (names.has(e.organizerId) ? { ...e, organizerName: names.get(e.organizerId) } : e));
}

/** Particular listings, for saved events and friends' plans outside the search area. */
export async function eventsById(ids: string[]): Promise<Listings> {
  if (!ids.length) return { events: [], venues: [] };
  const rows = check(await db().from('events').select('*, venue:venues(*)').in('id', ids)) as (EventRow & { venue: VenueRow })[];
  return { events: await withOrganizerNames(rows.map(toSeries)), venues: rows.map((r) => toVenue(r.venue)) };
}

/** Asks the server to refresh imported listings around a point. Failures are quiet: organizer listings still show. */
export async function refreshImports(lat: number, lng: number): Promise<number> {
  const res = await db().functions.invoke('import-area', { body: { lat, lng } });
  return res.error ? 0 : ((res.data as { imported?: number })?.imported ?? 0);
}

// ---------------------------------------------------------------------------
// The signed-in person
// ---------------------------------------------------------------------------

export async function myProfile(userId: string): Promise<Profile> {
  return toProfile(check(await db().from('profiles').select('*').eq('id', userId).single()) as ProfileRow);
}

const INSTAGRAM_HELP = 'Instagram usernames are up to 30 letters, numbers, dots or underscores.';

/** "@Dana.Art" and "https://www.instagram.com/dana.art/" both become "dana.art". */
export function cleanInstagram(input: string): string {
  return input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/^@/, '')
    .toLowerCase();
}

export async function saveProfile(userId: string, p: Partial<Pick<Profile, 'displayName' | 'handle' | 'genres' | 'types' | 'sharing' | 'color' | 'instagram' | 'discoverable'>> & { avatarUrl?: string | null }) {
  const row: Record<string, unknown> = {};
  if (p.displayName !== undefined) row.display_name = p.displayName.trim() || null;
  if (p.handle !== undefined) row.handle = p.handle.trim().toLowerCase();
  if (p.genres !== undefined) row.genres = p.genres;
  if (p.types !== undefined) row.types = p.types;
  if (p.sharing !== undefined) row.sharing = p.sharing;
  if (p.color !== undefined) row.color = p.color;
  if (p.instagram !== undefined) row.instagram = cleanInstagram(p.instagram) || null;
  if (p.discoverable !== undefined) row.discoverable = p.discoverable;
  if (p.avatarUrl !== undefined) row.avatar_url = p.avatarUrl;
  const res = await db().from('profiles').update(row).eq('id', userId);
  if (res.error) {
    if (res.error.code === '23505') throw new Error('That username is taken.');
    if (res.error.code === '23514' && res.error.message.includes('instagram')) throw new Error(INSTAGRAM_HELP);
    if (res.error.code === '23514') throw new Error('Usernames are 3 to 30 lowercase letters, numbers, dots or underscores.');
    throw new Error(res.error.message);
  }
}

export interface MyPlans {
  plans: Record<string, Plan>;
  reminders: Record<string, Reminder>;
  hidden: string[];
}

export async function myPlans(userId: string): Promise<MyPlans> {
  const rows = check(await db().from('plans').select('*').eq('user_id', userId)) as PlanRow[];
  const out: MyPlans = { plans: {}, reminders: {}, hidden: [] };
  for (const r of rows) {
    const k = planKey(r);
    out.plans[k] = r.plan;
    out.reminders[k] = r.reminder;
    if (r.hidden) out.hidden.push(k);
  }
  return out;
}

export async function upsertPlans(userId: string, items: { key: string; plan: Plan; reminder: Reminder; hidden: boolean }[]) {
  if (!items.length) return;
  const rows = items.map((i) => ({ user_id: userId, ...splitKey(i.key), plan: i.plan, reminder: i.reminder, hidden: i.hidden }));
  check(await db().from('plans').upsert(rows));
}

export async function deletePlans(userId: string, keys: string[]) {
  for (const key of keys) {
    const { event_id, date } = splitKey(key);
    check(await db().from('plans').delete().match({ user_id: userId, event_id, date }));
  }
}

export async function deleteMyAccount() {
  check(await db().rpc('delete_my_account'));
}

// ---------------------------------------------------------------------------
// Friends
// ---------------------------------------------------------------------------

interface FriendshipRow {
  requester: string;
  addressee: string;
  status: 'pending' | 'accepted';
}

export interface FriendsData {
  friends: Friend[];
  requests: FriendRequest[];
  /** People this person has asked, who haven't answered yet. */
  sent: FriendRequest[];
  /** Friends' invites to events, newest first. */
  invites: Invite[];
}

export async function friendsData(userId: string): Promise<FriendsData> {
  const links = check(await db().from('friendships').select('*')) as FriendshipRow[];
  const otherIds = links.map((l) => (l.requester === userId ? l.addressee : l.requester));
  if (!otherIds.length) return { friends: [], requests: [], sent: [], invites: [] };
  const inviteRows = check(
    await db().from('invites').select('id, sender, event_id, date, seen').eq('recipient', userId).order('created_at', { ascending: false }).limit(50),
  ) as { id: string; sender: string; event_id: string; date: string; seen: boolean }[];
  const profiles = (check(await db().from('profiles').select('*').in('id', otherIds)) as ProfileRow[]).map(toProfile);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const accepted = links.filter((l) => l.status === 'accepted').map((l) => (l.requester === userId ? l.addressee : l.requester));
  const planRows = accepted.length ? (check(await db().from('plans').select('*').in('user_id', accepted)) as PlanRow[]) : [];

  const asRequest = (id: string): FriendRequest | null => {
    const p = byId.get(id);
    return p ? { id, name: p.displayName, handle: p.handle, initials: initialsOf(p.displayName), color: p.color, avatarUrl: p.avatarUrl } : null;
  };
  const friends: Friend[] = accepted
    .map((id) => byId.get(id))
    .filter((p): p is Profile => Boolean(p))
    .map((p) => ({
      id: p.id,
      name: p.displayName,
      initials: initialsOf(p.displayName),
      color: p.color,
      avatarUrl: p.avatarUrl,
      likes: p.genres,
      plans: Object.fromEntries(planRows.filter((r) => r.user_id === p.id).map((r) => [planKey(r), r.plan])),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    friends,
    requests: links.filter((l) => l.status === 'pending' && l.addressee === userId).map((l) => asRequest(l.requester)).filter((x): x is FriendRequest => Boolean(x)),
    sent: links.filter((l) => l.status === 'pending' && l.requester === userId).map((l) => asRequest(l.addressee)).filter((x): x is FriendRequest => Boolean(x)),
    invites: inviteRows.flatMap((r) => {
      const from = asRequest(r.sender);
      return from ? [{ id: r.id, key: planKey(r), from, seen: r.seen }] : [];
    }),
  };
}

/** People matching a name, exact email, username or Instagram username. At most 10. */
export async function searchPeople(text: string): Promise<PersonFound[]> {
  const q = /instagram\.com\//i.test(text) ? cleanInstagram(text) : text.trim();
  if (q.replace(/^@/, '').length < 2) return [];
  const rows = check(await db().rpc('search_people', { p_query: q })) as
    { id: string; handle: string; display_name: string | null; color: string; avatar_url: string | null; instagram: string | null }[];
  return rows.map((r) => {
    const name = r.display_name || r.handle;
    return { id: r.id, name, handle: r.handle, initials: initialsOf(name), color: r.color, avatarUrl: r.avatar_url ?? undefined, instagram: r.instagram ?? undefined };
  });
}

/** Sends a friend request by username. Returns what to tell the person. */
export async function sendFriendRequest(userId: string, handle: string): Promise<string> {
  const clean = handle.trim().replace(/^@/, '').toLowerCase();
  if (!clean) return 'Type a username.';
  const found = check(await db().rpc('find_profile', { p_handle: clean })) as { id: string; display_name: string | null; handle: string }[];
  if (!found?.length) return `No one has the username @${clean}.`;
  const res = await db().from('friendships').insert({ requester: userId, addressee: found[0].id });
  if (res.error?.code === '23505') return `You've already asked @${clean}.`;
  if (res.error) throw new Error(res.error.message);
  return `Request sent to ${found[0].display_name || '@' + found[0].handle}.`;
}

export async function answerFriendRequest(userId: string, fromId: string, accept: boolean) {
  const q = db().from('friendships');
  check(
    accept
      ? await q.update({ status: 'accepted' }).match({ requester: fromId, addressee: userId })
      : await q.delete().match({ requester: fromId, addressee: userId }),
  );
}

export async function removeFriend(userId: string, otherId: string) {
  check(await db().from('friendships').delete().or(`and(requester.eq.${userId},addressee.eq.${otherId}),and(requester.eq.${otherId},addressee.eq.${userId})`));
}

export async function blockPerson(userId: string, otherId: string) {
  await removeFriend(userId, otherId);
  check(await db().from('blocks').insert({ blocked_profile: otherId }));
}

// ---------------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------------

export async function reportEvent(eventId: string, reason: string) {
  check(await db().from('reports').insert({ event_id: eventId, reason }));
}

export async function reportPerson(profileId: string, reason: string) {
  check(await db().from('reports').insert({ profile_id: profileId, reason }));
}

export async function blockOrganizer(organizerId: string) {
  check(await db().from('blocks').insert({ blocked_organizer: organizerId }));
}

// ---------------------------------------------------------------------------
// Organizers
// ---------------------------------------------------------------------------

interface OrganizerRow {
  id: string;
  name: string;
  role: string;
  website: string | null;
  logo_url: string | null;
  verified: boolean;
}

const toOrganizer = (r: OrganizerRow): Organizer => ({ id: r.id, name: r.name, role: r.role, website: r.website ?? undefined, logoUrl: r.logo_url ?? undefined, verified: r.verified });

/** The public part of an organizer, shown on their event pages. */
export async function organizerCard(organizerId: string): Promise<(Organizer & { claimed: boolean }) | null> {
  const res = await db().from('organizers').select('id, name, role, website, logo_url, verified, owner').eq('id', organizerId).maybeSingle();
  const row = res.data as (OrganizerRow & { owner: string | null }) | null;
  // Listings the Go to Groove team added for an organizer have no owner until the organizer claims them.
  return row ? { ...toOrganizer(row), claimed: row.owner !== null } : null;
}

/** Sets whether the organizer is a venue, artist or event promoter. */
export async function setOrganizerRole(organizerId: string, role: string): Promise<void> {
  check(await db().from('organizers').update({ role }).eq('id', organizerId));
}

/** Sets or clears an organizer's logo. */
export async function setOrganizerLogo(organizerId: string, url: string | null): Promise<void> {
  check(await db().from('organizers').update({ logo_url: url }).eq('id', organizerId));
}

export async function myOrganizer(userId: string): Promise<Organizer | null> {
  const rows = check(await db().from('organizers').select('*').eq('owner', userId).order('created_at').limit(1)) as OrganizerRow[];
  return rows[0] ? toOrganizer(rows[0]) : null;
}

export async function createOrganizer(
  userId: string,
  o: { name: string; role: string; website?: string; verificationMethod: string; verificationNote?: string },
): Promise<Organizer> {
  const row = check(
    await db()
      .from('organizers')
      .insert({ owner: userId, name: o.name.trim(), role: o.role, website: o.website || null, verification_method: o.verificationMethod, verification_note: o.verificationNote || null })
      .select()
      .single(),
  ) as OrganizerRow;
  return toOrganizer(row);
}

export interface ClaimPreview {
  organizerId: string;
  name: string;
  events: number;
  claimed: boolean;
}

/** Whose listings a claim link is for. Null when the code is not valid. */
export async function claimPreview(code: string): Promise<ClaimPreview | null> {
  const rows = check(await db().rpc('claim_preview', { p_code: code })) as { organizer_id: string; name: string; events: number; claimed: boolean }[];
  const r = rows[0];
  return r ? { organizerId: r.organizer_id, name: r.name, events: r.events, claimed: r.claimed } : null;
}

/** Takes over listings added for an organizer before they joined. */
export async function claimOrganizer(code: string, userId: string): Promise<Organizer> {
  check(await db().rpc('claim_organizer', { p_code: code }));
  const o = await myOrganizer(userId);
  if (!o) throw new Error('Claimed, but the organizer could not be loaded. Try again.');
  return o;
}

/** Takes over an unclaimed organizer's listings. "verified" when the email matched their website, else "claimed". */
export async function claimListing(organizerId: string, userId: string): Promise<{ organizer: Organizer; result: 'verified' | 'claimed' }> {
  const result = check(await db().rpc('claim_listing', { p_org: organizerId })) as 'verified' | 'claimed';
  const o = await myOrganizer(userId);
  if (!o) throw new Error('Claimed, but the organizer could not be loaded. Try again.');
  return { organizer: o, result };
}

export interface ClaimHint {
  name: string;
  host: string | null;
  /** The organizer's public email, masked: "gr•••@musiccenter.org". */
  email_hint: string | null;
  claimed: boolean;
}

export async function claimHint(organizerId: string): Promise<ClaimHint | null> {
  const rows = check(await db().rpc('claim_hint', { p_org: organizerId })) as ClaimHint[];
  return rows?.[0] ?? null;
}

export async function organizerListings(organizerId: string): Promise<Listings> {
  const venues = (check(await db().from('venues').select('*').eq('organizer_id', organizerId)) as VenueRow[]).map(toVenue);
  const rows = check(await db().from('events').select('*, venue:venues(*)').eq('organizer_id', organizerId)) as (EventRow & { venue: VenueRow })[];
  const all = new Map(venues.map((v) => [v.id, v]));
  for (const r of rows) if (!all.has(r.venue.id)) all.set(r.venue.id, toVenue(r.venue));
  return { events: rows.map(toSeries), venues: [...all.values()] };
}

export async function addVenue(organizerId: string, v: { name: string; type: string; address: string; lat: number; lng: number }): Promise<Venue> {
  const row = check(await db().from('venues').insert({ organizer_id: organizerId, ...v }).select().single()) as VenueRow;
  return toVenue(row);
}

/** Changes a venue the organizer owns. */
export async function updateVenue(id: string, v: { name: string; type: string; address: string; lat: number; lng: number }): Promise<Venue> {
  const rows = check(await db().from('venues').update({ ...v, source: 'organizer' }).eq('id', id).select()) as VenueRow[];
  if (!rows[0]) throw new Error("You can't change this venue. Add your own venue instead.");
  return toVenue(rows[0]);
}

/** Sets the password of a private event, or clears it with null. */
export async function setEventPassword(eventId: string, password: string | null): Promise<void> {
  check(await db().rpc('set_event_password', { p_event: eventId, p_password: password }));
}

/** Whether the organizer's private event has a password (never the password itself). */
export async function eventHasPassword(eventId: string): Promise<boolean> {
  return Boolean(check(await db().rpc('event_has_password', { p_event: eventId })));
}

/** Opens a private event with its password. Empty when the password is wrong. */
export async function openPrivateEvent(eventId: string, password: string): Promise<Listings> {
  const rows = check(await db().rpc('open_private_event', { p_event: eventId, p_password: password })) as { event: EventRow; venue: VenueRow }[];
  if (!rows?.length) return { events: [], venues: [] };
  return { events: await withOrganizerNames(rows.map((r) => toSeries(r.event))), venues: rows.map((r) => toVenue(r.venue)) };
}

/** Invites friends to one date of an event. Friends already invited to it are skipped. */
export async function sendInvites(userId: string, eventId: string, date: DateStr, friendIds: string[]): Promise<void> {
  if (!friendIds.length) return;
  const rows = friendIds.map((recipient) => ({ sender: userId, recipient, event_id: eventId, date }));
  check(await db().from('invites').upsert(rows, { onConflict: 'sender,recipient,event_id,date', ignoreDuplicates: true }));
}

export async function markInvitesSeen(ids: string[]): Promise<void> {
  if (ids.length) check(await db().from('invites').update({ seen: true }).in('id', ids));
}

export async function deleteInvite(id: string): Promise<void> {
  check(await db().from('invites').delete().eq('id', id));
}

/** Venues already on the site whose name or address contains the text, for suggestions when adding a venue. */
export async function findVenues(text: string): Promise<Venue[]> {
  const q = text.replace(/[%_,()*]/g, ' ').trim();
  if (q.length < 2) return [];
  const rows = check(await db().from('venues').select('*').or(`name.ilike.%${q}%,address.ilike.%${q}%`).limit(20)) as VenueRow[];
  return rows.map(toVenue);
}

/** Creates or updates a listing. New listings get their id from the database. */
export async function saveEvent(organizerId: string, s: EventSeries, isNew: boolean): Promise<EventSeries> {
  const row = fromSeries(s, organizerId);
  const res = isNew
    ? await db().from('events').insert(row).select().single()
    : await db().from('events').update(row).eq('id', s.id).select().single();
  return toSeries(check(res) as EventRow);
}

/** Uploads an event's main image into the organizer's folder and returns its public address. */
export async function uploadEventImage(organizerId: string, image: Blob): Promise<string> {
  const path = `${organizerId}/${crypto.randomUUID()}.jpg`;
  const bucket = db().storage.from('event-images');
  const { error } = await bucket.upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/**
 * Uploads a profile picture or organizer logo and returns its public address.
 * People's pictures go under people/<user id>/, organizer logos under organizers/<organizer id>/.
 */
export async function uploadPicture(folder: `people/${string}` | `organizers/${string}`, image: Blob): Promise<string> {
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const bucket = db().storage.from('profile-pictures');
  const { error } = await bucket.upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Many listings at once, from a spreadsheet. */
export async function saveEvents(organizerId: string, list: EventSeries[]): Promise<number> {
  if (!list.length) return 0;
  const rows = check(await db().from('events').insert(list.map((s) => fromSeries(s, organizerId))).select('id')) as { id: string }[];
  return rows.length;
}

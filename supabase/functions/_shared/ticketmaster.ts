// Turns Ticketmaster Discovery API events into Go to Groove venues and listings.
// Pure code with no Deno or network use, so the app's test runner can check it.
// Ticketmaster's terms require linking to their event page for tickets: ticket_url is that link.

export interface TmVenue {
  id: string;
  name: string;
  address?: { line1?: string };
  city?: { name?: string };
  state?: { stateCode?: string; name?: string };
  postalCode?: string;
  location?: { latitude?: string; longitude?: string };
}

export interface TmEvent {
  id: string;
  name: string;
  url?: string;
  info?: string;
  pleaseNote?: string;
  dates?: { start?: { localDate?: string; localTime?: string; dateTBA?: boolean; timeTBA?: boolean }; status?: { code?: string } };
  classifications?: { segment?: { name?: string }; genre?: { name?: string }; subGenre?: { name?: string } }[];
  priceRanges?: { min?: number; max?: number; currency?: string }[];
  images?: { url: string; width?: number; ratio?: string }[];
  ageRestrictions?: { legalAgeEnforced?: boolean };
  _embedded?: { venues?: TmVenue[] };
}

export interface VenueInsert {
  source: 'ticketmaster';
  external_id: string;
  name: string;
  type: string;
  address: string;
  lat: number;
  lng: number;
}

export interface EventInsert {
  source: 'ticketmaster';
  external_id: string;
  title: string;
  category: string;
  genres: string[];
  start_date: string;
  start_time: string;
  last_date: string;
  free: boolean;
  price: string | null;
  ages: string;
  ticket_url: string | null;
  image_url: string | null;
  description: string;
  status: 'live';
}

/**
 * Ticketmaster genre names that match Go to Groove genres.
 * Keep the right-hand names in step with GENRES in src/data/catalog.ts (a test checks this).
 */
export const GENRE_MAP: Record<string, string> = {
  rock: 'Rock',
  pop: 'Pop',
  'hip-hop/rap': 'Hip-Hop',
  'r&b': 'R&B',
  jazz: 'Jazz',
  blues: 'Blues',
  country: 'Country',
  folk: 'Folk',
  'dance/electronic': 'Electronic',
  electronic: 'Electronic',
  classical: 'Classical',
  metal: 'Metal',
  punk: 'Punk',
  alternative: 'Indie',
  indie: 'Indie',
  reggae: 'Reggae',
  latin: 'Latin',
  funk: 'Soul & Funk',
  soul: 'Soul & Funk',
  'religious': 'Gospel',
  gospel: 'Gospel',
  world: 'World',
};

function category(e: TmEvent): string | null {
  const c = e.classifications?.[0];
  const segment = c?.segment?.name?.toLowerCase() ?? '';
  const genre = c?.genre?.name?.toLowerCase() ?? '';
  if (segment === 'music') return 'concert';
  if (segment === 'arts & theatre') {
    if (genre.includes('comedy')) return 'comedy';
    if (genre.includes('fine art') || genre.includes('visual')) return 'art_event';
    if (genre.includes('dance')) return 'dance';
    if (genre.includes('fashion')) return 'fashion';
    if (genre.includes('literary') || genre.includes('literature') || genre.includes('poetry')) return 'literature';
    return 'theater';
  }
  if (segment === 'miscellaneous') {
    if (genre.includes('food') || genre.includes('drink')) return 'food';
    if (genre.includes('lecture') || genre.includes('seminar')) return 'talk';
    if (genre.includes('fitness') || genre.includes('health')) return 'workout';
    return 'community';
  }
  if (segment === 'sports') return genre.includes('motorsports') || genre.includes('racing') ? 'automotive' : 'sports';
  // Film isn't a Go to Groove category yet.
  return null;
}

function genres(e: TmEvent): string[] {
  const names = (e.classifications ?? []).flatMap((c) => [c.genre?.name, c.subGenre?.name]).filter((n): n is string => Boolean(n));
  return [...new Set(names.map((n) => GENRE_MAP[n.toLowerCase()]).filter(Boolean))].slice(0, 3);
}

function price(e: TmEvent): string | null {
  const p = e.priceRanges?.[0];
  if (!p || p.min === undefined) return null;
  const sym = !p.currency || p.currency === 'USD' ? '$' : `${p.currency} `;
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  return p.max !== undefined && p.max > p.min ? `${fmt(p.min)} to ${fmt(p.max)}` : fmt(p.min);
}

/** The widest 16:9 image, which fits the event page best. */
function image(e: TmEvent): string | null {
  const imgs = (e.images ?? []).filter((i) => i.url?.startsWith('https://'));
  const wide = imgs.filter((i) => i.ratio === '16_9').sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
  return (wide[0] ?? imgs[0])?.url ?? null;
}

function venueType(cat: string): string {
  return cat === 'concert' ? 'Concert hall' : cat === 'comedy' || cat === 'theater' ? 'Theater' : cat === 'art' || cat === 'art_event' ? 'Gallery' : cat === 'sports' || cat === 'automotive' ? 'Arena & stadium' : cat === 'farmers_market' ? 'Outdoor & park' : 'Community center';
}

/** One Ticketmaster event as a venue and a listing, or null if it can't be shown (no place, no date, cancelled, or a category we don't list). */
export function mapEvent(e: TmEvent): { venue: VenueInsert; event: EventInsert } | null {
  const v = e._embedded?.venues?.[0];
  const lat = Number(v?.location?.latitude);
  const lng = Number(v?.location?.longitude);
  const start = e.dates?.start;
  const status = e.dates?.status?.code;
  const cat = category(e);
  if (!v || !Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  if (!start?.localDate || start.dateTBA || !/^\d{4}-\d{2}-\d{2}$/.test(start.localDate)) return null;
  if (status === 'cancelled' || status === 'offsale' || status === 'postponed') return null;
  if (!cat) return null;
  const time = start.localTime && !start.timeTBA ? start.localTime.slice(0, 5) : '19:00';
  const address = [v.address?.line1, v.city?.name, v.state?.stateCode ?? v.state?.name, v.postalCode].filter(Boolean).join(', ');
  const p = price(e);
  return {
    venue: { source: 'ticketmaster', external_id: v.id, name: v.name.slice(0, 120), type: venueType(cat), address, lat, lng },
    event: {
      source: 'ticketmaster',
      external_id: e.id,
      title: e.name.slice(0, 140),
      category: cat,
      genres: cat === 'concert' ? genres(e) : [],
      start_date: start.localDate,
      start_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '19:00',
      last_date: start.localDate,
      free: false,
      price: p,
      ages: e.ageRestrictions?.legalAgeEnforced ? '21+' : 'See tickets',
      ticket_url: e.url?.startsWith('http') ? e.url : null,
      image_url: image(e),
      description: [e.info, e.pleaseNote].filter(Boolean).join('\n\n').slice(0, 5000),
      status: 'live',
    },
  };
}

/** Imports are refreshed per grid cell of about 17 miles, at most every 12 hours. */
export function cellOf(lat: number, lng: number): string {
  const step = 0.25;
  return `${Math.round(lat / step) * step}:${Math.round(lng / step) * step}`;
}

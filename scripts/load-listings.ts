// Sends the Los Angeles listings in src/data/losAngeles.ts to the live database. GitHub runs this whenever that
// file changes (.github/workflows/listings.yml). It adds new listings and corrects ones nobody has claimed;
// it can't touch anything else (see supabase/migrations/20270106000000_listing_loader.sql).
//
//   LISTINGS_KEY=... node --experimental-strip-types scripts/load-listings.ts     (--print shows what would be sent)
import { readFileSync } from 'node:fs';
import { LA_EVENTS, LA_ORGANIZERS, LA_REMOVED, LA_VENUES } from '../src/data/losAngeles.ts';

/** The last date a listing happens, or null if it repeats forever. */
function lastDate(e: (typeof LA_EVENTS)[number]): string | null {
  const ends = e.recurrence?.ends;
  if (ends?.kind === 'never') return null;
  if (ends?.kind === 'count') throw new Error(`${e.id}: give a repeating listing an end date, not a number of times.`);
  return [e.start, ...(e.extraDates ?? []), ...(ends?.kind === 'date' ? [ends.date] : [])].sort().at(-1)!;
}

const today = new Date(Date.now() - 24 * 3_600_000).toISOString().slice(0, 10);
const orgName = new Map(LA_ORGANIZERS.map((o) => [o.id, o.name]));
const events = LA_EVENTS.map((e) => ({
  id: e.id, organizer: orgName.get(e.organizerId), venue: e.venueId, title: e.title, category: e.category,
  genres: e.genres, extra_types: e.extraTypes ?? [], venue_tags: e.venueTags ?? [],
  start_date: e.start, start_time: e.startTime, end_time: e.endTime ?? null, recurrence: e.recurrence ?? null,
  extra_dates: e.extraDates ?? [], cancelled_dates: e.cancelledDates ?? [], last_date: lastDate(e),
  free: e.free, price: e.price ?? null, ages: e.ages, ticket_url: e.ticketUrl ?? null, description: e.description,
})).filter((e) => (e.last_date === null || e.last_date >= today) && !LA_REMOVED.includes(e.id));
const payload = {
  organizers: LA_ORGANIZERS.map((o) => ({ name: o.name, role: o.role, website: o.website, contact_url: o.contactUrl, contact_email: o.contactEmail ?? null })),
  venues: LA_VENUES.map(({ id, name, type, address, lat, lng }) => ({ id, name, type, address, lat, lng })),
  events,
  removed: LA_REMOVED,
};

if (process.argv.includes('--print')) {
  console.log(JSON.stringify(payload));
} else {
  const key = process.env.LISTINGS_KEY;
  if (!key) {
    console.log('::notice::LISTINGS_KEY is not set, so nothing was loaded. See LAUNCH.md, "Automatic listings".');
    process.exit(0);
  }
  const env = Object.fromEntries(
    readFileSync(new URL('../.env.production', import.meta.url), 'utf8').split('\n').filter((l) => /^VITE_\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
  );
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/load_listings`, {
    method: 'POST',
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_key: key.trim(), p: payload }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.log(`::error::The listings didn't load: ${text.slice(0, 500)}`);
    process.exit(1);
  }
  console.log(`Loaded: ${text}`);
}

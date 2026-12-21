// Edge function: refreshes Ticketmaster listings around a point.
// The app calls it when someone searches an area. Each ~17-mile cell is refreshed at most every 12 hours,
// which keeps well inside Ticketmaster's free limit (5,000 calls a day).
//
// Secrets (set with `supabase secrets set`): TICKETMASTER_API_KEY.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { cellOf, mapEvent, type TmEvent } from '../_shared/ticketmaster.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const REFRESH_HOURS = 12;
const RADIUS_MILES = 25;
const DAYS_AHEAD = 90;
const PAGES = 4; // 4 × 200 = up to 800 events per cell
/** At most this many cell refreshes a day: 1,000 × 4 pages stays under Ticketmaster's 5,000 daily calls. */
const DAILY_CELLS = 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const key = Deno.env.get('TICKETMASTER_API_KEY');
  if (!key) return json({ imported: 0, note: 'Ticketmaster import is not set up.' });

  let lat: number, lng: number;
  try {
    ({ lat, lng } = await req.json());
  } catch {
    return json({ error: 'Send {lat, lng}.' }, 400);
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: 'Bad position.' }, 400);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const cell = cellOf(lat, lng);
  const [cLat, cLng] = cell.split(':').map(Number);

  // Claim the cell, so many people searching the same area at once trigger one import.
  const fresh = new Date(Date.now() - REFRESH_HOURS * 3_600_000).toISOString();
  const { data: existing } = await db.from('import_cells').select('imported_at').eq('cell', cell).maybeSingle();
  if (existing && existing.imported_at > fresh) return json({ imported: 0, cached: true });
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db.from('import_cells').select('cell', { count: 'exact', head: true }).gt('imported_at', dayAgo);
  if ((count ?? 0) >= DAILY_CELLS) return json({ imported: 0, note: 'Daily import limit reached.' });
  await db.from('import_cells').upsert({ cell, imported_at: new Date().toISOString() });

  const start = new Date();
  const end = new Date(start.getTime() + DAYS_AHEAD * 86_400_000);
  const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const found: TmEvent[] = [];
  for (let page = 0; page < PAGES; page++) {
    const q = new URLSearchParams({
      apikey: key,
      latlong: `${cLat},${cLng}`,
      radius: String(RADIUS_MILES),
      unit: 'miles',
      size: '200',
      page: String(page),
      sort: 'date,asc',
      startDateTime: iso(start),
      endDateTime: iso(end),
    });
    const res = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?${q}`);
    if (!res.ok) break;
    const body = await res.json();
    found.push(...((body?._embedded?.events ?? []) as TmEvent[]));
    if (page + 1 >= (body?.page?.totalPages ?? 0)) break;
  }

  const mapped = found.map(mapEvent).filter((m): m is NonNullable<ReturnType<typeof mapEvent>> => m !== null);
  if (!mapped.length) return json({ imported: 0 });

  // Venues first, then listings pointing at them.
  const venues = [...new Map(mapped.map((m) => [m.venue.external_id, m.venue])).values()];
  const { data: savedVenues, error: vErr } = await db.from('venues').upsert(venues, { onConflict: 'source,external_id' }).select('id, external_id');
  if (vErr) return json({ error: vErr.message }, 500);
  const venueId = new Map((savedVenues ?? []).map((v) => [v.external_id, v.id]));

  const events = [...new Map(mapped.map((m) => [m.event.external_id, { ...m.event, venue_id: venueId.get(m.venue.external_id) }])).values()].filter((e) => e.venue_id);
  // Listings an organizer has claimed (organizer_id set) keep the organizer's edits.
  const { data: claimed } = await db.from('events').select('external_id').eq('source', 'ticketmaster').not('organizer_id', 'is', null).in('external_id', events.map((e) => e.external_id));
  const skip = new Set((claimed ?? []).map((c) => c.external_id));
  const toSave = events.filter((e) => !skip.has(e.external_id));
  const { error: eErr } = await db.from('events').upsert(toSave, { onConflict: 'source,external_id' });
  if (eErr) return json({ error: eErr.message }, 500);

  return json({ imported: toSave.length });
});

// Makes the built website readable by search engines. Run after `vite build`:
//
//   VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... VITE_SITE_URL=https://gotogroove.com npx tsx scripts/prerender.ts
//
// It writes, into dist/:
// - event/<id>@<date>.html for every upcoming date of every live listing (next DAYS days), each with
//   its own title, description, share preview, Google event details (schema.org Event) and readable text.
//   GitHub Pages then answers those addresses with "200 OK" instead of "not found".
// - <screen>.html copies for the app's other screens, so they load with "200 OK" too.
// - sitemap.xml and robots.txt.
// - 404.html, the app itself, for every other address.
// Without the Supabase settings it uses the sample Los Angeles listings.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { datesBetween } from '../src/lib/recurrence';
import { addDays, formatLong, formatTime, today } from '../src/lib/dates';
import { categoryInfo } from '../src/data/catalog';
import { LA_EVENTS, LA_ORGANIZERS, LA_VENUES } from '../src/data/losAngeles';
import type { DateStr, EventSeries } from '../src/types';

const DAYS = 60;
const DIST = process.env.DIST || 'dist';
const SITE = (process.env.VITE_SITE_URL || 'https://gotogroove.com').replace(/^http:\/\//, 'https://').replace(/\/$/, '');
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const TIME_ZONE = 'America/Los_Angeles';
const SITE_NAME = 'Go to Groove';
const HOME_TITLE = 'Go to Groove: concerts, classes, art and things to do near you';
const HOME_DESCRIPTION =
  'Find concerts, DJ nights, gallery openings, yoga and fitness classes, markets, comedy and free events near you in Los Angeles. Pick your days and see what’s on, nearest first.';

interface Listing {
  series: EventSeries;
  venue: { name: string; address: string; type: string };
  organizer?: string;
}

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

interface Row {
  id: string;
  title: string;
  category: EventSeries['category'];
  genres: string[] | null;
  extra_types: string[] | null;
  start_date: string;
  start_time: string;
  end_time: string | null;
  recurrence: EventSeries['recurrence'] | null;
  extra_dates: string[] | null;
  cancelled_dates: string[] | null;
  free: boolean;
  price: string | null;
  ages: string;
  ticket_url: string | null;
  image_url: string | null;
  description: string;
  status: EventSeries['status'];
  venue: { name: string; address: string; type: string } | null;
  organizer: { name: string } | null;
}

async function liveListings(): Promise<Listing[]> {
  const out: Listing[] = [];
  for (let offset = 0; ; offset += 1000) {
    const url =
      `${SUPABASE_URL}/rest/v1/events?select=*,venue:venues(name,address,type),organizer:organizers(name)` +
      `&status=in.(live,imported)&order=id&limit=1000&offset=${offset}`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_KEY!, Authorization: `Bearer ${SUPABASE_KEY}` } });
    if (!res.ok) throw new Error(`Reading listings failed: ${res.status} ${await res.text()}`);
    const rows = (await res.json()) as Row[];
    for (const r of rows) {
      if (!r.venue) continue;
      out.push({
        series: {
          id: r.id,
          title: r.title,
          category: r.category,
          genres: r.genres ?? [],
          extraTypes: (r.extra_types ?? []) as EventSeries['extraTypes'],
          venueId: '',
          start: r.start_date,
          startTime: r.start_time,
          endTime: r.end_time ?? undefined,
          recurrence: r.recurrence ?? undefined,
          extraDates: r.extra_dates ?? undefined,
          cancelledDates: r.cancelled_dates ?? undefined,
          free: r.free,
          price: r.price ?? undefined,
          ages: r.ages,
          ticketUrl: r.ticket_url ?? undefined,
          imageUrl: r.image_url ?? undefined,
          description: r.description,
          organizerId: '',
          status: r.status,
        },
        venue: r.venue,
        organizer: r.organizer?.name,
      });
    }
    if (rows.length < 1000) return out;
  }
}

function sampleListings(): Listing[] {
  const venues = new Map(LA_VENUES.map((v) => [v.id, v]));
  const orgs = new Map(LA_ORGANIZERS.map((o) => [o.id, o.name]));
  return LA_EVENTS.flatMap((s) => {
    const v = venues.get(s.venueId);
    return v ? [{ series: s, venue: { name: v.name, address: v.address, type: v.type }, organizer: orgs.get(s.organizerId) }] : [];
  });
}

// ---------------------------------------------------------------------------
// Page parts
// ---------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s: string, n: number) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};

/** "2026-12-31T20:00:00-08:00" for a Los Angeles date and time. */
function isoLocal(date: DateStr, time: string): string {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' }).formatToParts(guess);
  const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT-08:00';
  const offset = name.replace('GMT', '') || '+00:00';
  return `${date}T${time}:00${offset}`;
}

const eventPath = (key: string) => `/event/${key}`;

interface Head {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: string;
  noindex?: boolean;
  jsonLd?: object;
}

/** The built index.html with this page's title, description, share preview and (optionally) readable content. */
function page(template: string, head: Head, body = ''): string {
  const url = `${SITE}${head.path}`;
  const image = head.image || `${SITE}/icon-512.png`;
  const tags = [
    `<title>${esc(head.title)}</title>`,
    `<meta name="description" content="${esc(head.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    head.noindex ? `<meta name="robots" content="noindex" />` : '',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${head.type ?? 'website'}" />`,
    `<meta property="og:title" content="${esc(head.title)}" />`,
    `<meta property="og:description" content="${esc(head.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta name="twitter:card" content="${head.image ? 'summary_large_image' : 'summary'}" />`,
    head.jsonLd ? `<script type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
  return template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<meta property="og:[^>]*>/g, '')
    .replace('</head>', `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

function eventPage(template: string, l: Listing, date: DateStr): { path: string; html: string } {
  const s = l.series;
  const key = `${s.id}@${date}`;
  const path = eventPath(key);
  const when = `${formatLong(date)} at ${formatTime(s.startTime)}`;
  const type = categoryInfo(s.category)?.single ?? 'Event';
  const price = s.free ? 'Free' : s.price;
  const title = `${s.title} · ${formatLong(date)} · ${l.venue.name}`;
  const description = clip(`${when} at ${l.venue.name}, ${l.venue.address}. ${price ? `${price}. ` : ''}${s.description}`, 158);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: s.title,
    startDate: isoLocal(date, s.startTime),
    ...(s.endTime ? { endDate: isoLocal(s.endTime < s.startTime ? addDays(date, 1) : date, s.endTime) } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: l.venue.name, address: l.venue.address },
    description: clip(s.description || `${type} at ${l.venue.name}.`, 500),
    url: `${SITE}${path}`,
    ...(s.imageUrl ? { image: [s.imageUrl] } : {}),
    ...(l.organizer ? { organizer: { '@type': 'Organization', name: l.organizer } } : {}),
    ...(s.free || s.ticketUrl
      ? {
          offers: {
            '@type': 'Offer',
            url: s.ticketUrl || `${SITE}${path}`,
            ...(s.free ? { price: 0 } : {}),
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
    ...(s.free ? { isAccessibleForFree: true } : {}),
  };

  const body = [
    `<main style="max-width:640px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;line-height:1.5">`,
    `<p><a href="${SITE}/">Go to Groove</a> · ${esc(type)}</p>`,
    s.imageUrl ? `<img src="${esc(s.imageUrl)}" alt="" style="width:100%;border-radius:12px" />` : '',
    `<h1>${esc(s.title)}</h1>`,
    `<p><strong>${esc(when)}${s.endTime ? ` to ${esc(formatTime(s.endTime))}` : ''}</strong></p>`,
    `<p>${esc(l.venue.name)}<br />${esc(l.venue.address)}</p>`,
    price ? `<p>${esc(price)}${s.ages ? ` · ${esc(s.ages)}` : ''}</p>` : '',
    s.genres.length ? `<p>${esc(s.genres.join(', '))}</p>` : '',
    l.organizer ? `<p>Listed by ${esc(l.organizer)}</p>` : '',
    s.description ? `<p>${esc(s.description).replace(/\n+/g, '</p><p>')}</p>` : '',
    s.ticketUrl ? `<p><a href="${esc(s.ticketUrl)}" rel="nofollow">Tickets and details</a></p>` : '',
    `<p><a href="${SITE}/">Find more events near you</a></p>`,
    `</main>`,
  ]
    .filter(Boolean)
    .join('');

  return { path, html: page(template, { title, description, path, image: s.imageUrl, type: 'article', jsonLd }, body) };
}

/** The app's other screens: same app, their own title, and only some meant for search results. */
const SCREENS: { path: string; title: string; index?: boolean }[] = [
  { path: '/privacy', title: 'Privacy policy · Go to Groove', index: true },
  { path: '/terms', title: 'Terms of use · Go to Groove', index: true },
  { path: '/map', title: 'Events near you on a map · Go to Groove', index: true },
  { path: '/welcome', title: 'Welcome · Go to Groove' },
  { path: '/filters', title: 'Filters · Go to Groove' },
  { path: '/saved', title: 'Saved events · Go to Groove' },
  { path: '/friends', title: 'Friends · Go to Groove' },
  { path: '/signin', title: 'Sign in · Go to Groove' },
  { path: '/account', title: 'Your account · Go to Groove' },
  { path: '/location', title: 'Change location · Go to Groove' },
  { path: '/org', title: 'For venues, artists and promoters · Go to Groove' },
  { path: '/org/signup', title: 'List your events for free · Go to Groove' },
  { path: '/org/new', title: 'New event · Go to Groove' },
];

// "/event/x" is written as event/x.html: GitHub Pages serves that at /event/x with no redirect
// (a folder with index.html would redirect to /event/x/ first).
function write(path: string, html: string) {
  const file = join(DIST, `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// ---------------------------------------------------------------------------

const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const listings = SUPABASE_URL && SUPABASE_KEY ? await liveListings() : sampleListings();
const from = today();
const to = addDays(from, DAYS - 1);
const urls: { loc: string; priority: string }[] = [{ loc: `${SITE}/`, priority: '1.0' }];

// The app itself, for addresses with no page of their own. Written before index.html changes.
writeFileSync(join(DIST, '404.html'), page(template, { title: SITE_NAME, description: HOME_DESCRIPTION, path: '/', noindex: true }));

let count = 0;
for (const l of listings) {
  for (const date of datesBetween(l.series, from, to)) {
    const { path, html } = eventPage(template, l, date);
    write(path, html);
    urls.push({ loc: `${SITE}${path}`, priority: '0.7' });
    count++;
  }
}

for (const sc of SCREENS) {
  write(sc.path, page(template, { title: sc.title, description: HOME_DESCRIPTION, path: sc.path, noindex: !sc.index }));
  if (sc.index) urls.push({ loc: `${SITE}${sc.path}`, priority: '0.3' });
}

writeFileSync(join(DIST, 'index.html'), page(template, { title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/', jsonLd: {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: `${SITE}/`,
} }));

const stamp = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${stamp}</lastmod><priority>${u.priority}</priority></url>`).join('\n') +
    `\n</urlset>\n`,
);
writeFileSync(
  join(DIST, 'robots.txt'),
  ['User-agent: *', 'Allow: /', 'Disallow: /org', 'Disallow: /account', 'Disallow: /signin', 'Disallow: /claim/', 'Disallow: /claim-event/', 'Disallow: /add/', 'Disallow: /flyer/', '', `Sitemap: ${SITE}/sitemap.xml`, ''].join('\n'),
);

console.log(`Wrote ${count} event pages from ${listings.length} listings, ${SCREENS.length} screens, sitemap.xml (${urls.length} addresses) and robots.txt.`);

// Reads upcoming shows from venue websites that use the same calendar system (AEG / Goldenvoice venues:
// "events/detail" pages, AXS tickets) and writes them to src/data/imported.ts, which the listings include.
// Only venues whose robots.txt allows it are read, slowly. Only facts are copied: title, date, time, ages,
// and the venue's own event link. Run:  node scripts/import-venues.mjs   (needs Playwright's Chromium)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

// venueId and organizerId must exist in src/data/losAngeles.ts.
export const SOURCES = [
  { key: 'roxy', url: 'https://www.theroxy.com/', venueId: 'la-v-roxy', organizerId: 'la-roxy' },
  { key: 'elrey', url: 'https://www.theelrey.com/', venueId: 'la-v-el-rey', organizerId: 'la-el-rey' },
  { key: 'troubadour', url: 'https://www.troubadour.com/events', venueId: 'la-v-troubadour', organizerId: 'la-troubadour' },
  { key: 'novo', url: 'https://www.thenovodtla.com/', venueId: 'imp-v-novo', organizerId: 'imp-novo' },
  { key: 'warfield', url: 'https://www.thewarfieldtheatre.com/', venueId: 'imp-v-warfield', organizerId: 'imp-warfield' },
  { key: 'regency', url: 'https://www.theregencyballroom.com/', venueId: 'imp-v-regency', organizerId: 'imp-regency' },
];
const UA = 'GoToGrooveBot/1.0 (+https://gotogroove.com)';
const DAYS = 60;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const pad = (n) => String(n).padStart(2, '0');
const todayLA = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
function addDays(d, n) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }

/** "SAT. FEB 20", "Fri, January 22, 2027", "SATURDAY, JANUARY 9" -> "2027-02-20" (the next such date on or after today). */
export function parseDate(text, today = todayLA()) {
  const m = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/i);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase().slice(0, 3)) + 1, day = Number(m[2]);
  if (!month || day < 1 || day > 31) return null;
  let year = m[3] ? Number(m[3]) : Number(today.slice(0, 4));
  let d = `${year}-${pad(month)}-${pad(day)}`;
  if (!m[3] && d < addDays(today, -1)) d = `${year + 1}-${pad(month)}-${pad(day)}`;
  return d;
}
/** "7:00 PM" -> "19:00" */
export function parseTime(t) {
  const m = t && t.match(/(\d{1,2}):(\d\d)\s*([ap])\.?m/i);
  if (!m) return null;
  let h = Number(m[1]) % 12; if (m[3].toLowerCase() === 'p') h += 12;
  return `${pad(h)}:${m[2]}`;
}
const LABEL = /^(buy tickets|get tickets|more info|details|low tickets|sold out|tickets|rsvp|free|on sale.*|presale.*|cancel+ed|postponed|new date.*|moved to.*|.*presents?:?|doors.*|show.*|all ages|\d\d\+.*|\d\d & over|date|\W*|view all|event details)$/i;
/** "Goldenvoice Presents", "LUCID Live Music & AIVN", "Goldenvoice & cool is dead": who's putting the show on, not the show. */
const PRESENTER = /\bpresents?\b|goldenvoice|live music|^troubadour presents/i;
const JUNK = /buy tickets|more info|sold out|get tickets|\d\d & over|\d\d\+/i;
const DATELINE = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}/i;

/** Turns one calendar entry's text into a show, or null if it isn't one we can list. */
export function parseCard(text) {
  const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
  const all = lines.join(' | ');
  if (/cancel+ed|postponed/i.test(all)) return null;
  const date = parseDate(all);
  if (!date) return null;
  const doors = parseTime(all.match(/doors(?:\s*open)?:?\s*\|?\s*(\d{1,2}:\d\d\s*[ap]\.?m)/i)?.[1]);
  const show = parseTime(all.match(/show:?\s*\|?\s*(\d{1,2}:\d\d\s*[ap]\.?m)/i)?.[1]);
  const ages = /all ages/i.test(all) ? 'All ages' : /\b21\s*(\+|& over)/i.test(all) ? '21+' : /\b18\s*(\+|& over)/i.test(all) ? '18+' : null;
  const presentsAt = lines.findIndex((l) => PRESENTER.test(l));
  const candidates = lines.filter((l, i) => (presentsAt < 0 || i > presentsAt) && !LABEL.test(l) && !DATELINE.test(l) && !JUNK.test(l) && !/^(with|w\/|special guest)/i.test(l) && !/\d:\d\d/.test(l));
  let title = candidates[0];
  let subtitle = null;
  // "Beginning of Forever Tour | ALLEYCVT": the tour name comes first, the act (in capitals) second.
  if (candidates[1] && candidates[1] === candidates[1].toUpperCase() && /[A-Z]{2}/.test(candidates[1]) && title !== title.toUpperCase()) {
    subtitle = title;
    title = candidates[1];
  }
  if (!title || title.length > 140) return null;
  const withLine = lines.find((l) => /^(with|special guest)/i.test(l) && !JUNK.test(l));
  const support = withLine ?? (!subtitle && candidates[1] && candidates[1].length < 90 ? candidates[1] : null);
  return { title, subtitle, date, doors, show, ages, support };
}

const nice = (s) => (s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/(^|[\s(\-/&])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s);

async function robotsAllows(origin, path) {
  try {
    const r = await fetch(origin + '/robots.txt', { headers: { 'User-Agent': UA } });
    if (!r.ok) return true;
    let applies = false, ok = true, best = -1;
    for (const raw of (await r.text()).split('\n')) {
      const [k, ...v] = raw.split('#')[0].split(':'); const key = (k || '').trim().toLowerCase(), val = v.join(':').trim();
      if (key === 'user-agent') applies = val === '*' || UA.toLowerCase().includes(val.toLowerCase());
      else if (applies && (key === 'disallow' || key === 'allow') && val && path.startsWith(val.replace(/\*.*$/, '')) && val.length > best) { best = val.length; ok = key === 'allow'; }
    }
    return ok;
  } catch { return true; }
}

async function readSource(ctx, src, today) {
  const url = new URL(src.url);
  if (!(await robotsAllows(url.origin, url.pathname)) || !(await robotsAllows(url.origin, '/events/detail'))) return { error: 'robots.txt does not allow it' };
  const page = await ctx.newPage();
  await page.goto(src.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(6000);
  // One entry per event page: the largest block around its link that holds no other event's link.
  const cards = await page.evaluate(() => {
    const idOf = (h) => (h.match(/events\/detail\/?(?:\?event_id=)?([\w-]+)/) || [])[1];
    const out = new Map();
    for (const a of document.querySelectorAll('a[href*="events/detail"]')) {
      const id = idOf(a.href); if (!id || out.has(id)) continue;
      let el = a;
      while (el.parentElement) {
        const ids = new Set([...el.parentElement.querySelectorAll('a[href*="events/detail"]')].map((x) => idOf(x.href)));
        if (ids.size > 1) break;
        el = el.parentElement;
      }
      out.set(id, { href: a.href, text: el.innerText || '' });
    }
    return [...out.entries()].map(([id, v]) => ({ id, ...v }));
  });
  await page.close();
  const shows = [];
  for (const c of cards) {
    let s = parseCard(c.text);
    if (s && !s.doors && !s.show) {
      // The calendar left the time out: read it from the show's own page (slowly).
      const d = await ctx.newPage();
      try { await d.goto(c.href, { waitUntil: 'domcontentloaded', timeout: 30000 }); await d.waitForTimeout(2500); const t = await d.locator('body').innerText(); s = { ...s, ...Object.fromEntries(Object.entries(parseCard(`${s.title}\n${s.date}\n${t}`) || {}).filter(([k, v]) => ['doors', 'show', 'ages'].includes(k) && v)) }; } catch {}
      await d.close();
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    if (!s || !(s.show || s.doors) || s.date < today || s.date > addDays(today, DAYS)) continue;
    shows.push({ ...s, id: c.id, href: c.href.split('#')[0] });
  }
  return { shows };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const today = todayLA();
  const b = await chromium.launch();
  const ctx = await b.newContext({ userAgent: `Mozilla/5.0 (compatible; ${UA})` });
  const events = [], report = [];
  for (const src of SOURCES) {
    try {
      const r = await readSource(ctx, src, today);
      if (r.error) { report.push(`${src.key}: skipped (${r.error})`); continue; }
      for (const s of r.shows) {
        const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; };
        const note = [
          s.show && s.doors ? `Doors open at ${clock(s.doors)}.` : !s.show ? 'The time shown is when doors open.' : '',
          s.support ? `With ${nice(s.support.replace(/^(with|w\/)\s*|^special guests?:?\s*/i, ''))}.` : '',
        ].filter(Boolean).join(' ');
        events.push({
          id: `imp-${src.key}-${s.id}`, title: nice(s.title) + (s.subtitle ? ` – ${nice(s.subtitle)}` : ''), category: 'concert', genres: [], venueId: src.venueId,
          start: s.date, startTime: s.show || s.doors, free: false, ages: s.ages || 'See event page',
          organizerId: src.organizerId, ticketUrl: s.href, note: note || undefined,
        });
      }
      report.push(`${src.key}: ${r.shows.length} shows`);
    } catch (e) { report.push(`${src.key}: failed (${String(e.message).split('\n')[0].slice(0, 80)})`); }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
  await b.close();
  events.sort((a, z) => a.start.localeCompare(z.start) || a.id.localeCompare(z.id));
  const body = events.map((e) => '  ' + JSON.stringify(e)).join(',\n');
  writeFileSync(
    new URL('../src/data/imported.ts', import.meta.url),
    `// Written by scripts/import-venues.mjs on ${today} from the venues' own calendars. Don't edit by hand: run the script again.\n` +
      `export interface ImportedShow { id: string; title: string; category: 'concert'; genres: string[]; venueId: string; start: string; startTime: string; free: boolean; ages: string; organizerId: string; ticketUrl: string; note?: string }\n\n` +
      `export const IMPORTED_CHECKED_ON = '${today}';\n\nexport const IMPORTED_SHOWS: ImportedShow[] = [\n${body}${events.length ? ',' : ''}\n];\n`,
  );
  console.log(report.join('\n') + `\nWrote ${events.length} shows to src/data/imported.ts`);
}

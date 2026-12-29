import { useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useStore } from '../state/store';
import { categoryInfo } from '../data/catalog';
import { addDays, formatShort, formatTime, today } from '../lib/dates';
import { datesBetween, describeRecurrence } from '../lib/recurrence';
import { CSV_TEMPLATE, parseCsv, rowsToEvents } from '../lib/csv';
import { BottomNav, Segmented } from '../components/ui';
import PicturePicker from '../components/PicturePicker';
import { initialsOf } from '../data/remote';
import { Chevron, Plus, Qr, Repeat, Share, Verified } from '../components/Icons';
import { config } from '../lib/config';
import type { DateStr, EventSeries } from '../types';

type Tab = 'upcoming' | 'review' | 'drafts' | 'past';
const HORIZON = 120;

export default function OrgDashboard() {
  const store = useStore();
  const { organizer, myEvents } = store;
  const [tab, setTab] = useState<Tab>('upcoming');
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; problems?: string[] } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const t = today();

  if (store.mode === 'live' && !store.account) return <Navigate to="/signin?next=/org" replace />;
  if (!organizer) return <Navigate to="/org/signup" replace />;

  const upcomingDates = (e: EventSeries) => datesBetween(e, t, addDays(t, HORIZON));
  // Share the next date of an event: the phone's share menu, or a copied link on a computer.
  const [shared, setShared] = useState<string | null>(null);
  const shareEvent = async (e: EventSeries, date: DateStr) => {
    const url = `${config.siteUrl}/event/${e.id}@${date}`;
    const text = `${e.title}, ${formatShort(date)} at ${store.venue(e.venueId)?.name ?? ''}`.trim();
    if (navigator.share) return navigator.share({ title: e.title, text, url }).catch(() => {});
    await navigator.clipboard?.writeText(`${text} ${url}`);
    setShared(e.id);
  };
  const lists: Record<Tab, EventSeries[]> = {
    upcoming: myEvents.filter((e) => e.status === 'live' && upcomingDates(e).length > 0),
    review: myEvents.filter((e) => e.status === 'imported'),
    drafts: myEvents.filter((e) => e.status === 'draft'),
    past: myEvents.filter((e) => e.status === 'live' && upcomingDates(e).length === 0),
  };
  const shown = lists[tab];
  const datesThisWeek = lists.upcoming.reduce((n, e) => n + datesBetween(e, t, addDays(t, 6)).length, 0);

  const change = (e: EventSeries, patch: Partial<EventSeries>) =>
    store.saveEvent({ ...e, ...patch }, false).catch((err) => setNote({ text: err instanceof Error ? err.message : String(err) }));
  const cancelDate = (e: EventSeries, d: DateStr) => change(e, { cancelledDates: [...(e.cancelledDates ?? []), d] });
  const restoreDates = (e: EventSeries) => change(e, { cancelledDates: (e.cancelledDates ?? []).filter((d) => d < t) });
  // Ending a series keeps past dates and stops new ones after yesterday.
  const endSeries = (e: EventSeries) => e.recurrence && change(e, { recurrence: { ...e.recurrence, ends: { kind: 'date', date: addDays(t, -1) } } });

  const upload = async (file: File) => {
    setNote(null);
    const { events, problems } = rowsToEvents(parseCsv(await file.text()), store.myVenues, organizer.id);
    if (problems.length) {
      setNote({ text: `Nothing was added. Fix ${problems.length === 1 ? 'this' : 'these'} and upload again:`, problems });
      return;
    }
    try {
      const n = await store.saveEvents(events);
      setNote({ text: `Added ${n} event${n === 1 ? '' : 's'}.` });
    } catch (err) {
      setNote({ text: err instanceof Error ? err.message : String(err) });
    }
  };
  const downloadTemplate = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
    a.download = 'go-to-groove-events.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="screen">
      <main className="scroll">
        <div className="between" style={{ alignItems: 'center' }}>
          <div className="stack" style={{ gap: 2 }}>
            <span className="overline">Organizer</span>
            <h1 style={{ fontSize: 26 }} className="row">
              {organizer.name}
              {organizer.verified && <span title="Verified" style={{ marginLeft: 6, display: 'inline-flex' }}><Verified /></span>}
            </h1>
          </div>
          <Link to="/" className="link-btn">Back to app</Link>
        </div>
        <PicturePicker value={organizer.logoUrl} initials={initialsOf(organizer.name)} color="#e0218a" label="logo or photo" onPick={store.setOrganizerLogo} />
        {!organizer.verified && (
          <div className="info">Your listings are live. We're checking you run {organizer.name}; a Verified badge appears when we're done.</div>
        )}

        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: 0 }}>
          <div className="stat"><b>{lists.upcoming.length}</b><span className="small">Live listings</span></div>
          <div className="stat"><b>{datesThisWeek}</b><span className="small">Dates this week</span></div>
          <div className="stat"><b>{store.myVenues.length}</b><span className="small">Venues</span></div>
        </div>

        <Link to="/org/new" className="btn primary big" style={{ textDecoration: 'none' }}>
          <Plus size={18} /> New event
        </Link>
        <div className="grid2" style={{ gap: 10 }}>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>Upload a spreadsheet</button>
          <button type="button" className="btn quiet" onClick={downloadTemplate}>Get the template</button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = '';
          }}
        />
        {note && (
          <div className="info" role="status">
            {note.text}
            {note.problems && (
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {note.problems.slice(0, 12).map((p) => <li key={p}>{p}</li>)}
                {note.problems.length > 12 && <li>and {note.problems.length - 12} more</li>}
              </ul>
            )}
          </div>
        )}

        <Segmented<Tab>
          label="Listings"
          value={tab}
          onChange={setTab}
          options={[
            ['upcoming', `Upcoming ${lists.upcoming.length}`],
            ['review', `To review ${lists.review.length}`],
            ['drafts', `Drafts ${lists.drafts.length}`],
            ['past', `Past ${lists.past.length}`],
          ]}
        />
        {tab === 'review' && shown.length > 0 && (
          <div className="info">We found these on other sites. Check the details, then publish them as yours.</div>
        )}

        {shown.length === 0 && <div className="empty">Nothing here yet.</div>}
        {shown.map((e) => {
          const cat = categoryInfo(e.category);
          const dates = upcomingDates(e);
          const isOpen = open === e.id;
          const cancelled = (e.cancelledDates ?? []).filter((d) => d >= t);
          return (
            <div key={e.id} className="card stack" style={{ gap: 10 }}>
              <div className="between" style={{ alignItems: 'flex-start', gap: 10 }}>
                <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                  <span className="status" style={{ alignSelf: 'flex-start', color: cat.color, background: cat.bg }}>{cat.single}</span>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{e.title}</span>
                  {e.visibility === 'private' && <span className="small" style={{ fontWeight: 600 }}>Private · link and password only</span>}
                  <span className="muted" style={{ fontSize: 13 }}>
                    {e.recurrence ? (
                      <span className="row" style={{ gap: 5 }}><Repeat size={14} /> {describeRecurrence(e.start, e.recurrence, e.startTime)}</span>
                    ) : (
                      `${formatShort(e.start)} · ${formatTime(e.startTime)}`
                    )}
                  </span>
                  <span className="small">{store.venue(e.venueId)?.name}</span>
                </div>
                <Link to={`/org/event/${e.id}`} className="link-btn" style={{ flex: 'none' }}>Edit</Link>
              </div>

              {tab === 'upcoming' && dates[0] && (
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn quiet" style={{ flex: 1, fontSize: 14, minHeight: 44 }} onClick={() => shareEvent(e, dates[0])}>
                    <Share size={16} /> Share
                  </button>
                  <Link className="btn quiet" style={{ flex: 1, fontSize: 14, minHeight: 44 }} to={`/flyer/${encodeURIComponent(`${e.id}@${dates[0]}`)}`}>
                    <Qr size={16} /> Flyer &amp; QR
                  </Link>
                  <Link className="btn quiet" style={{ flex: 1, fontSize: 14, minHeight: 44 }} to={`/event/${e.id}@${dates[0]}`}>
                    View page
                  </Link>
                </div>
              )}
              {shared === e.id && <span className="small" role="status">Link copied. Paste it into a message, post or email.</span>}

              {(tab === 'review' || tab === 'drafts') && (
                <button type="button" className="btn primary" onClick={() => change(e, { status: 'live' })}>
                  {tab === 'review' ? 'Looks right, publish' : 'Publish'}
                </button>
              )}

              {tab === 'upcoming' && (dates.length > 1 || e.recurrence) && (
                <>
                  <button type="button" className="link-btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : e.id)} style={{ alignSelf: 'flex-start', textDecoration: 'none' }}>
                    {dates.length} upcoming date{dates.length === 1 ? '' : 's'}
                    <Chevron size={16} style={{ transform: isOpen ? 'rotate(90deg)' : undefined, verticalAlign: 'middle' }} />
                  </button>
                  {isOpen && (
                    <div className="stack" style={{ gap: 6 }}>
                      {dates.slice(0, 8).map((d) => (
                        <div key={d} className="between" style={{ alignItems: 'center', borderTop: '1px solid var(--line)', paddingTop: 6 }}>
                          <span style={{ fontSize: 14 }}>{formatShort(d)}</span>
                          <button type="button" className="link-btn" onClick={() => cancelDate(e, d)}>Cancel this date</button>
                        </div>
                      ))}
                      {dates.length > 8 && <span className="small">and {dates.length - 8} more in the next {HORIZON} days</span>}
                      {cancelled.length > 0 && (
                        <div className="between" style={{ alignItems: 'center' }}>
                          <span className="small">{cancelled.length} date{cancelled.length === 1 ? '' : 's'} cancelled</span>
                          <button type="button" className="link-btn" onClick={() => restoreDates(e)}>Restore</button>
                        </div>
                      )}
                      {e.recurrence && (
                        <button type="button" className="btn" style={{ color: 'var(--danger)' }} onClick={() => endSeries(e)}>End the whole series</button>
                      )}
                    </div>
                  )}
                </>
              )}
              {tab === 'upcoming' && dates.length === 1 && !e.recurrence && (
                <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => cancelDate(e, dates[0])}>Cancel event</button>
              )}
            </div>
          );
        })}
      </main>
      <BottomNav />
    </div>
  );
}

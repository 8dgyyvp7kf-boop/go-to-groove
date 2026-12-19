import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useStore, type State } from '../state/store';
import { SAMPLE_ORGANIZER } from '../data/sample';
import { categoryInfo } from '../data/catalog';
import { addDays, formatShort, formatTime, today } from '../lib/dates';
import { datesBetween, describeRecurrence } from '../lib/recurrence';
import { Segmented } from '../components/ui';
import { Chevron, Plus, Repeat } from '../components/Icons';
import type { DateStr, EventSeries } from '../types';

type Tab = 'upcoming' | 'review' | 'drafts' | 'past';
const HORIZON = 120;

/** Apply a change to one listing, whether it is sample data or one the organizer created. */
function changeSeries(s: State, series: EventSeries, patch: Partial<EventSeries>): State {
  if (s.createdEvents.some((e) => e.id === series.id)) {
    return { ...s, createdEvents: s.createdEvents.map((e) => (e.id === series.id ? { ...e, ...patch } : e)) };
  }
  return { ...s, sampleChanges: { ...s.sampleChanges, [series.id]: { ...(s.sampleChanges[series.id] ?? {}), ...patch } } };
}

export default function OrgDashboard() {
  const { state, update, events } = useStore();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [open, setOpen] = useState<string | null>(null);
  const t = today();

  if (!state.organizerSignedUp) return <Navigate to="/org/signup" replace />;

  const mine = events.filter((e) => e.organizerId === SAMPLE_ORGANIZER.id);
  const upcomingDates = (e: EventSeries) => datesBetween(e, t, addDays(t, HORIZON));
  const lists: Record<Tab, EventSeries[]> = {
    upcoming: mine.filter((e) => e.status === 'live' && upcomingDates(e).length > 0),
    review: mine.filter((e) => e.status === 'imported'),
    drafts: mine.filter((e) => e.status === 'draft'),
    past: mine.filter((e) => e.status === 'live' && upcomingDates(e).length === 0),
  };
  const shown = lists[tab];
  const datesThisWeek = lists.upcoming.reduce((n, e) => n + datesBetween(e, t, addDays(t, 6)).length, 0);
  const saves = Object.keys(state.plans).filter((k) => mine.some((e) => k.startsWith(`${e.id}@`))).length;

  const cancelDate = (e: EventSeries, d: DateStr) =>
    update((s) => changeSeries(s, e, { cancelledDates: [...(e.cancelledDates ?? []), d] }));
  const restoreDates = (e: EventSeries) => update((s) => changeSeries(s, e, { cancelledDates: [] }));
  const endSeries = (e: EventSeries) => {
    if (!e.recurrence) return;
    // Ending a series keeps past dates and stops new ones after yesterday.
    update((s) => changeSeries(s, e, { recurrence: { ...e.recurrence!, ends: { kind: 'date', date: addDays(t, -1) } } }));
  };
  const setStatus = (e: EventSeries, status: EventSeries['status']) => update((s) => changeSeries(s, e, { status }));

  return (
    <div className="screen">
      <main className="scroll">
        <div className="between" style={{ alignItems: 'center' }}>
          <div className="stack" style={{ gap: 2 }}>
            <span className="overline">Organizer</span>
            <h1 style={{ fontSize: 26 }}>{SAMPLE_ORGANIZER.name}</h1>
          </div>
          <Link to="/" className="link-btn">Back to app</Link>
        </div>

        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: 0 }}>
          <div className="stat"><b>{lists.upcoming.length}</b><span className="small">Live listings</span></div>
          <div className="stat"><b>{datesThisWeek}</b><span className="small">Dates this week</span></div>
          <div className="stat"><b>{saves}</b><span className="small">Saves (you)</span></div>
        </div>

        <Link to="/org/new" className="btn primary big" style={{ textDecoration: 'none' }}>
          <Plus size={18} /> New event
        </Link>
        <div className="grid2" style={{ gap: 10 }}>
          <button type="button" className="btn" disabled title="Coming in phase 2">Upload a spreadsheet</button>
          <button type="button" className="btn" disabled title="Coming in phase 2">Connect a calendar</button>
        </div>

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
                <div className="stack" style={{ gap: 4 }}>
                  <span className="status" style={{ alignSelf: 'flex-start', color: cat.color, background: cat.bg }}>{cat.single}</span>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{e.title}</span>
                  <span className="muted" style={{ fontSize: 13 }}>
                    {e.recurrence ? (
                      <span className="row" style={{ gap: 5 }}><Repeat size={14} /> {describeRecurrence(e.start, e.recurrence, e.startTime)}</span>
                    ) : (
                      `${formatShort(e.start)} · ${formatTime(e.startTime)}`
                    )}
                  </span>
                </div>
              </div>

              {tab === 'review' && (
                <button type="button" className="btn primary" onClick={() => setStatus(e, 'live')}>Looks right, publish</button>
              )}
              {tab === 'drafts' && (
                <button type="button" className="btn primary" onClick={() => setStatus(e, 'live')}>Publish</button>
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
                        <button type="button" className="btn" style={{ color: '#a3360b' }} onClick={() => endSeries(e)}>End the whole series</button>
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
    </div>
  );
}

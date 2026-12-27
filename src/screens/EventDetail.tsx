import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { config } from '../lib/config';
import { directionsUrl } from '../lib/location';
import { useStore } from '../state/store';
import { categoryInfo } from '../data/catalog';
import { addDays, formatLong, formatShort, formatTime } from '../lib/dates';
import { datesBetween, describeRecurrence } from '../lib/recurrence';
import { walkingMinutes } from '../lib/geo';
import { downloadIcs } from '../lib/ics';
import { Avatar, BottomNav, Chip, Empty, useGoBack } from '../components/ui';
import HostedBy from '../components/HostedBy';
import { Back, Bell, Calendar, Check, Chevron, Flag, Navigate, People, Pin, Qr, Repeat, Share, Star } from '../components/Icons';
import InviteToEvent from '../components/InviteToEvent';
import EventImage from '../components/EventImage';
import ClaimCard from '../components/ClaimCard';
import PrivateDoor from '../components/PrivateDoor';
import type { Plan, Reminder } from '../types';

const REMINDERS: [Reminder, string][] = [
  ['off', 'Off'],
  ['1d', '1 day before'],
  ['3h', '3 hours before'],
  ['1h', '1 hour before'],
];

const REPORT_REASONS = ['Wrong date, time or place', "It's cancelled", 'Spam or a scam', 'Offensive or unsafe', 'Something else'];

export default function EventDetail() {
  const { key = '' } = useParams();
  const store = useStore();
  const { state, update, occurrence, friends: allFriends } = store;
  const navigate = useNavigate();
  const goBack = useGoBack();
  const o = occurrence(decodeURIComponent(key));
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState('');
  const [inviting, setInviting] = useState(false);
  const decodedKey = decodeURIComponent(key);
  // Links and QR codes can be opened from anywhere: load the listing if it isn't here yet.
  useEffect(() => store.ensureEvent(decodedKey), [decodedKey, store.ensureEvent]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageTitle = o ? `${o.series.title} · ${formatLong(o.date)} · ${o.venue.name}` : '';
  useEffect(() => {
    if (!pageTitle) return;
    const before = document.title;
    document.title = pageTitle;
    return () => {
      document.title = before;
    };
  }, [pageTitle]);

  // A private event opens for its organizer and for people who entered its password.
  const locked = Boolean(o && o.series.visibility === 'private' && store.organizer?.id !== o.series.organizerId && !state.unlocked?.[o.series.id]);
  if (!o || locked) {
    const seriesId = decodedKey.split('@')[0];
    return (
      <div className="screen">
        <main className="scroll">
          <button type="button" className="icon-btn" aria-label="Back" onClick={goBack}>
            <Back />
          </button>
          {store.loading && !o ? <Empty>Loading…</Empty> : <PrivateDoor seriesId={seriesId} knownPrivate={locked} />}
        </main>
        <BottomNav />
      </div>
    );
  }

  const plan = state.plans[o.key];
  const reminder = state.reminders[o.key] ?? '3h';
  const cat = categoryInfo(o.series.category);
  const setPlan = (p: Plan) =>
    update((s) => {
      const plans = { ...s.plans };
      if (plans[o.key] === p) delete plans[o.key];
      else plans[o.key] = p;
      return { ...s, plans };
    });
  const friends = allFriends.filter((f) => f.plans[o.key]);
  const going = friends.filter((f) => f.plans[o.key] === 'going');
  const interested = friends.filter((f) => f.plans[o.key] === 'interested');
  const names = (fs: typeof friends) => fs.map((f) => f.name.split(' ')[0]).join(' and ');
  const upcoming = o.series.recurrence ? datesBetween(o.series, addDays(o.date, 1), addDays(o.date, 400)).slice(0, 3) : [];

  const url = `${config.siteUrl}/event/${o.key}`;
  const share = async () => {
    const text = `${o.series.title}, ${formatShort(o.date)} at ${o.venue.name}`;
    if (navigator.share) await navigator.share({ title: o.series.title, text, url }).catch(() => {});
    else await navigator.clipboard?.writeText(`${text} ${url}`);
  };
  const report = async (reason: string) => {
    try {
      await store.reportEvent(o.series.id, reason);
      setReported('Thanks. Our team will look at this listing.');
    } catch {
      setReported("That didn't send. Try again.");
    }
    setReporting(false);
  };
  const fromOrganizer = !o.series.organizerId.startsWith('import:');
  const native = Capacitor.isNativePlatform();

  return (
    <div className="screen">
      <main className="scroll" style={{ gap: 20 }}>
        <div className="hero">
          <EventImage series={o.series} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
          <button type="button" className="icon-btn" aria-label="Back" onClick={goBack}>
            <Back size={20} />
          </button>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          <div className="chips" style={{ gap: 6 }}>
            <span className="tag" style={{ color: cat.color, background: cat.bg, fontSize: 12 }}>{cat.single}</span>
            {[...o.series.genres, ...(o.series.extraTypes ?? []).map((c) => categoryInfo(c).single), ...(o.series.venueTags ?? [])].map((g) => (
              <span key={g} className="tag" style={{ background: 'var(--line-2)', fontSize: 12 }}>{g}</span>
            ))}
            <span className="tag" style={{ background: 'var(--line-2)', fontSize: 12 }}>{o.venue.type}</span>
          </div>
          <h1 style={{ fontSize: 28, lineHeight: 1.15 }}>{o.series.title}</h1>
          {fromOrganizer ? (
            <HostedBy organizerId={o.series.organizerId} />
          ) : (
            o.series.source === 'ticketmaster' && <span className="small">Listed from Ticketmaster</span>
          )}
        </div>
        {fromOrganizer && <ClaimCard organizerId={o.series.organizerId} eventKey={o.key} />}

        <div className="stack">
          <div className="grid2" role="group" aria-label="Your plans">
            <button type="button" className={`btn${plan === 'interested' ? ' primary' : ''}`} aria-pressed={plan === 'interested'} onClick={() => setPlan('interested')}>
              <Star size={18} filled={plan === 'interested'} />
              Interested
            </button>
            <button type="button" className={`btn${plan === 'going' ? ' primary' : ''}`} aria-pressed={plan === 'going'} onClick={() => setPlan('going')}>
              <Check size={18} />
              Going
            </button>
          </div>
          <span className="small">
            {plan === 'going'
              ? state.sharing === 'friends' ? "Added to Going. Your friends will see you're going." : 'Added to Going.'
              : plan === 'interested'
                ? state.sharing === 'friends' ? "Saved as Interested. Your friends will see you're interested." : 'Saved as Interested.'
                : 'Either one saves the event. Tap again to undo.'}
          </span>
          {plan === 'going' && (
            <div className="card stack" style={{ padding: 12, gap: 8 }}>
              <span id="remind" className="row" style={{ gap: 8, fontSize: 14, fontWeight: 600 }}>
                <Bell size={18} />
                Remind me
              </span>
              <div className="chips" role="radiogroup" aria-labelledby="remind" style={{ gap: 6 }}>
                {REMINDERS.map(([id, label]) => (
                  <Chip key={id} role="radio" on={reminder === id} onClick={() => update((s) => ({ ...s, reminders: { ...s.reminders, [o.key]: id } }))}>
                    {label}
                  </Chip>
                ))}
              </div>
              <span className="small">
                {reminder === 'off'
                  ? 'No reminder for this event.'
                  : native
                    ? "We'll send a notification on this phone before it starts."
                    : 'Reminders arrive in the Go to Groove phone app. On the web, use Add to calendar for a reminder.'}
              </span>
            </div>
          )}
          {friends.length > 0 && (
            <Link to="/friends" className="card row" style={{ padding: '8px 12px', textDecoration: 'none', minHeight: 44 }}>
              <span className="avatars">
                {friends.slice(0, 3).map((f) => <Avatar key={f.id} f={f} size={28} />)}
              </span>
              <span className="stack" style={{ gap: 1, flex: 1 }}>
                {going.length > 0 && <span style={{ fontSize: 14, fontWeight: 600 }}>{names(going)} {going.length === 1 ? 'is' : 'are'} going</span>}
                {interested.length > 0 && <span className="small">{names(interested)} {interested.length === 1 ? 'is' : 'are'} interested</span>}
              </span>
              <Chevron size={18} />
            </Link>
          )}
        </div>

        <div className="card stack" style={{ gap: 14 }}>
          <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
            <Calendar />
            <div className="stack" style={{ gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{formatLong(o.date)}</span>
              <span className="muted">
                {formatTime(o.series.startTime)}
                {o.series.endTime ? ` – ${formatTime(o.series.endTime)}` : ''}
              </span>
            </div>
          </div>
          {o.series.recurrence && (
            <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
              <Repeat />
              <div className="stack" style={{ gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{describeRecurrence(o.series.start, o.series.recurrence, o.series.startTime)}</span>
                {upcoming.length > 0 && <span className="muted">Next: {upcoming.map(formatShort).join(' · ')}</span>}
              </div>
            </div>
          )}
          <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
            <Pin />
            <div className="stack" style={{ gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{o.venue.name}</span>
              <span className="muted">{o.venue.address}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>
                {o.miles.toFixed(1)} mi away · about {walkingMinutes(o.miles)} min walk
              </span>
            </div>
          </div>
        </div>

        {o.series.description && (
          <section className="stack" style={{ gap: 8 }}>
            <h2>About</h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--ink-2)', whiteSpace: 'pre-line' }}>{o.series.description}</p>
          </section>
        )}

        <div className="grid2">
          <div className="card stat">
            <span className="small">Price</span>
            <span style={{ fontWeight: 600 }}>{o.series.free ? 'Free' : (o.series.price ?? 'See tickets')}</span>
          </div>
          <div className="card stat">
            <span className="small">Ages</span>
            <span style={{ fontWeight: 600 }}>{o.series.ages}</span>
          </div>
        </div>

        <div className="grid2">
          <button type="button" className="btn quiet" style={{ fontSize: 14 }} onClick={() => downloadIcs(o)}>
            <Calendar size={18} />
            Add to calendar
          </button>
          <button type="button" className="btn quiet" style={{ fontSize: 14 }} onClick={share}>
            <Share size={18} />
            Share
          </button>
          <button type="button" className="btn quiet" style={{ fontSize: 14 }} onClick={() => setInviting(!inviting)} aria-expanded={inviting}>
            <People size={18} />
            Invite friends
          </button>
          <Link className="btn quiet" style={{ fontSize: 14 }} to={`/flyer/${encodeURIComponent(o.key)}`}>
            <Qr size={18} />
            Flyer &amp; QR code
          </Link>
        </div>
        {inviting && <InviteToEvent o={o} onClose={() => setInviting(false)} />}

        {o.series.source === 'ticketmaster' && <span className="small">Listing from Ticketmaster. Tickets are sold on their site.</span>}
        {store.mode === 'live' && (
          <div className="stack" style={{ gap: 8 }}>
            {!reporting && !reported && (
              <button type="button" className="link-btn" style={{ alignSelf: 'flex-start', color: 'var(--muted)' }} onClick={() => setReporting(true)}>
                <Flag size={14} /> Report this listing
              </button>
            )}
            {reporting && (
              <div className="card stack" style={{ gap: 8 }}>
                <span style={{ fontWeight: 600 }}>What's wrong?</span>
                {REPORT_REASONS.map((r) => (
                  <button key={r} type="button" className="btn quiet" style={{ justifyContent: 'flex-start', fontSize: 14 }} onClick={() => report(r)}>{r}</button>
                ))}
                {fromOrganizer && (
                  <button
                    type="button"
                    className="btn quiet"
                    style={{ justifyContent: 'flex-start', fontSize: 14 }}
                    onClick={() => store.blockOrganizer(o.series.organizerId).then(() => navigate('/'), () => setReported("That didn't work. Try again."))}
                  >
                    Hide all events from this organizer
                  </button>
                )}
                <button type="button" className="link-btn" onClick={() => setReporting(false)}>Cancel</button>
              </div>
            )}
            {reported && <span className="small" role="status">{reported}</span>}
          </div>
        )}
      </main>
      <div className="footer">
        {o.venue.lat !== undefined && o.venue.lng !== undefined ? (
          <a className="btn big" href={directionsUrl(o.venue.lat, o.venue.lng, o.venue.name)} target="_blank" rel="noreferrer">
            <Navigate size={18} />
            Directions
          </a>
        ) : (
          <button type="button" className="btn big" disabled title="Sample venues have no address">
            <Navigate size={18} />
            Directions
          </button>
        )}
        {o.series.ticketUrl ? (
          <a className="btn primary big" style={{ flex: 1.4 }} href={o.series.ticketUrl} target="_blank" rel="noreferrer">
            {o.series.free ? 'Event page' : 'Get tickets'}
          </a>
        ) : (
          <button type="button" className="btn primary big" style={{ flex: 1.4 }} disabled>
            {o.series.free ? 'Free, no tickets' : 'Tickets coming soon'}
          </button>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

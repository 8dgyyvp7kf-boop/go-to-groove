import { Link, useNavigate, useParams } from 'react-router-dom';
import { friendsList, useStore } from '../state/store';
import { categoryInfo } from '../data/catalog';
import { addDays, formatLong, formatShort, formatTime } from '../lib/dates';
import { datesBetween, describeRecurrence } from '../lib/recurrence';
import { walkingMinutes } from '../lib/geo';
import { downloadIcs } from '../lib/ics';
import { Avatar, Chip, Empty } from '../components/ui';
import { Back, Bell, Calendar, Check, Chevron, Navigate, Pin, Repeat, Share, Star } from '../components/Icons';
import type { Plan, Reminder } from '../types';

const REMINDERS: [Reminder, string][] = [
  ['off', 'Off'],
  ['1d', '1 day before'],
  ['3h', '3 hours before'],
  ['1h', '1 hour before'],
];

export default function EventDetail() {
  const { key = '' } = useParams();
  const { state, update, occurrence } = useStore();
  const navigate = useNavigate();
  const o = occurrence(decodeURIComponent(key));

  if (!o) {
    return (
      <div className="screen">
        <main className="scroll">
          <button type="button" className="icon-btn" aria-label="Back" onClick={() => navigate(-1)}>
            <Back />
          </button>
          <Empty>This event isn't listed any more.</Empty>
        </main>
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
  const friends = friendsList(state).filter((f) => f.plans[o.key]);
  const going = friends.filter((f) => f.plans[o.key] === 'going');
  const interested = friends.filter((f) => f.plans[o.key] === 'interested');
  const names = (fs: typeof friends) => fs.map((f) => f.name.split(' ')[0]).join(' and ');
  const upcoming = o.series.recurrence ? datesBetween(o.series, addDays(o.date, 1), addDays(o.date, 400)).slice(0, 3) : [];

  const share = async () => {
    const text = `${o.series.title}, ${formatShort(o.date)} at ${o.venue.name}`;
    if (navigator.share) await navigator.share({ title: o.series.title, text, url: location.href }).catch(() => {});
    else await navigator.clipboard?.writeText(`${text} ${location.href}`);
  };

  return (
    <div className="screen">
      <main className="scroll" style={{ gap: 20 }}>
        <div className="hero">
          <span style={{ border: '1px dashed #77746d', padding: '8px 12px', borderRadius: 8 }}>Event photo from the organizer</span>
          <button type="button" className="icon-btn" aria-label="Back" onClick={() => navigate(-1)}>
            <Back size={20} />
          </button>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          <div className="chips" style={{ gap: 6 }}>
            <span className="tag" style={{ color: cat.color, background: cat.bg, fontSize: 12 }}>{cat.single}</span>
            {o.series.genres.map((g) => (
              <span key={g} className="tag" style={{ background: 'var(--line-2)', fontSize: 12 }}>{g}</span>
            ))}
            <span className="tag" style={{ background: 'var(--line-2)', fontSize: 12 }}>{o.venue.type}</span>
          </div>
          <h1 style={{ fontSize: 28, lineHeight: 1.15 }}>{o.series.title}</h1>
        </div>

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
                  : "We'll send a notification with the time, place and directions, and tell you right away if the event changes or is cancelled."}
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

        <section className="stack" style={{ gap: 8 }}>
          <h2>About</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--ink-2)' }}>{o.series.description}</p>
        </section>

        <div className="grid2">
          <div className="card stat">
            <span className="small">Price</span>
            <span style={{ fontWeight: 600 }}>{o.series.free ? 'Free' : (o.series.price ?? '[PRICE]')}</span>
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
        </div>
      </main>
      <div className="footer">
        <button type="button" className="btn big" disabled title="Directions arrive with real venue addresses in phase 2">
          <Navigate size={18} />
          Directions
        </button>
        {o.series.ticketUrl ? (
          <a className="btn primary big" style={{ flex: 1.4 }} href={o.series.ticketUrl} target="_blank" rel="noreferrer">
            Get tickets
          </a>
        ) : (
          <button type="button" className="btn primary big" style={{ flex: 1.4 }} disabled>
            {o.series.free ? 'Free, no tickets' : 'Tickets coming soon'}
          </button>
        )}
      </div>
    </div>
  );
}

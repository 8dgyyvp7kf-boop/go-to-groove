import { Link } from 'react-router-dom';
import { friendsList, parseKey, useStore } from '../state/store';
import { SAMPLE_REQUEST } from '../data/sample';
import { formatShort, formatTime, today } from '../lib/dates';
import { Avatar, Screen } from '../components/ui';
import { Chevron, Search } from '../components/Icons';
import type { Friend, Occurrence } from '../types';

export default function Friends() {
  const { state, update, occurrence } = useStore();
  const friends = friendsList(state);
  const t = today();

  // What friends are saving: one card per event date, soonest first.
  const byKey = new Map<string, Friend[]>();
  for (const f of friends) for (const key of Object.keys(f.plans)) byKey.set(key, [...(byKey.get(key) ?? []), f]);
  const feed = [...byKey.entries()]
    .filter(([key]) => parseKey(key).date >= t)
    .map(([key, fs]) => ({ o: occurrence(key), fs, key }))
    .filter((x): x is { o: Occurrence; fs: Friend[]; key: string } => Boolean(x.o))
    .sort((a, b) => a.o.date.localeCompare(b.o.date))
    .slice(0, 6);

  const who = (fs: Friend[], key: string) => {
    const g = fs.filter((f) => f.plans[key] === 'going').map((f) => f.name.split(' ')[0]);
    const i = fs.filter((f) => f.plans[key] === 'interested').map((f) => f.name.split(' ')[0]);
    const join = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);
    return [g.length && `${join(g)} ${g.length === 1 ? 'is' : 'are'} going`, i.length && `${join(i)} ${i.length === 1 ? 'is' : 'are'} interested`].filter(Boolean).join(' · ');
  };
  const counts = (f: Friend) => {
    const plans = Object.entries(f.plans).filter(([k]) => parseKey(k).date >= t);
    if (!plans.length) return 'New friend';
    const g = plans.filter(([, p]) => p === 'going').length;
    return `${g} going · ${plans.length - g} interested`;
  };

  return (
    <Screen>
      <h1>Friends</h1>
      <section className="stack">
        <label className="search">
          <Search size={18} />
          <span className="sr">Find friends by name or username</span>
          <input type="search" placeholder="Find friends by name or username" />
        </label>
        <div className="grid2">
          <button type="button" className="btn" style={{ minHeight: 44, fontSize: 14 }} onClick={() => navigator.clipboard?.writeText(location.origin)}>
            Invite with a link
          </button>
          <button type="button" className="btn" style={{ minHeight: 44, fontSize: 14 }} disabled title="Arrives with accounts in phase 3">
            Find from contacts
          </button>
        </div>
      </section>

      {state.request === 'pending' && (
        <section className="stack">
          <h2 className="overline">Friend requests</h2>
          <div className="card row" style={{ padding: '12px 14px', gap: 12 }}>
            <Avatar f={SAMPLE_REQUEST} size={44} />
            <span className="stack" style={{ flex: 1, gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{SAMPLE_REQUEST.name}</span>
              <span className="small">{SAMPLE_REQUEST.mutual} friends in common</span>
            </span>
            <button type="button" className="btn quiet" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} onClick={() => update((s) => ({ ...s, request: 'declined' }))}>
              Decline
            </button>
            <button type="button" className="btn primary" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} onClick={() => update((s) => ({ ...s, request: 'accepted' }))}>
              Accept
            </button>
          </div>
        </section>
      )}

      <section className="stack">
        <h2 className="overline">Friends are saving</h2>
        {feed.map(({ o, fs, key }) => (
          <Link key={key} to={`/event/${encodeURIComponent(key)}`} className="card stack" style={{ textDecoration: 'none', gap: 8 }}>
            <span className="row" style={{ gap: 8 }}>
              <span className="avatars">{fs.slice(0, 3).map((f) => <Avatar key={f.id} f={f} size={26} />)}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{who(fs, key)}</span>
            </span>
            <span className="stack" style={{ gap: 3 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{formatShort(o.date)} · {formatTime(o.series.startTime)}</span>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{o.series.title}</span>
              <span className="muted">{o.venue.name} · {o.miles.toFixed(1)} mi</span>
            </span>
          </Link>
        ))}
      </section>

      <section className="stack" style={{ gap: 4 }}>
        <h2 className="overline" style={{ marginBottom: 4 }}>Your friends · {friends.length}</h2>
        {friends.map((f) => (
          <Link key={f.id} to={`/friends/${f.id}`} className="row" style={{ minHeight: 56, textDecoration: 'none', gap: 12 }}>
            <Avatar f={f} />
            <span className="stack" style={{ flex: 1, gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</span>
              <span className="small">{counts(f)}</span>
            </span>
            <Chevron size={18} />
          </Link>
        ))}
      </section>
    </Screen>
  );
}

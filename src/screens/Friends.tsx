import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { parseKey, useStore } from '../state/store';
import { formatShort, formatTime, today } from '../lib/dates';
import { Avatar, Screen } from '../components/ui';
import { Chevron, Search } from '../components/Icons';
import InviteFriends from '../components/InviteFriends';
import type { Friend, Occurrence, PersonFound } from '../types';

export default function Friends() {
  const store = useStore();
  const { occurrence, friends, requests, sentRequests, mode, account } = store;
  const t = today();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<PersonFound[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  // Friends' invites to upcoming events. Opening this tab marks them seen.
  const invites = store.invites.filter((i) => parseKey(i.key).date >= t);
  const [newIds] = useState(() => new Set(store.invites.filter((i) => !i.seen).map((i) => i.id)));
  useEffect(() => {
    if (store.invites.some((i) => !i.seen)) store.markInvitesSeen();
  }, [store.invites]); // eslint-disable-line react-hooks/exhaustive-deps

  const search = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote('');
    setFound(null);
    try {
      const people = await store.searchPeople(query);
      setFound(people);
      if (!people.length) setNote("No one found. Check the spelling, or send them your invite link above.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const add = async (p: PersonFound) => {
    setBusy(true);
    try {
      setNote(await store.sendRequest(p.handle));
    } catch (err) {
      setNote(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const answer = (id: string, accept: boolean) => store.answerRequest(id, accept).catch((err) => setNote(err instanceof Error ? err.message : String(err)));
  const myHandle = account?.profile?.handle;
  if (mode === 'live' && !account) {
    return (
      <Screen>
        <h1>Friends</h1>
        <div className="card stack" style={{ gap: 12 }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>See what your friends are going to</span>
          <span className="muted" style={{ lineHeight: 1.5 }}>Sign in to add friends and share your saved events with them. Only friends you accept can see your list.</span>
          <Link to="/signin?next=/friends" className="btn primary" style={{ textDecoration: 'none' }}>Sign in</Link>
        </div>
      </Screen>
    );
  }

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
      {invites.length > 0 && (
        <section className="stack" style={{ gap: 8 }}>
          <h2>Invitations</h2>
          {invites.map((i) => {
            const o = occurrence(i.key);
            return (
              <div key={i.id} className="card row" style={{ gap: 12, alignItems: 'center' }}>
                <Avatar f={i.from} size={40} />
                <Link to={`/event/${i.key}`} className="stack" style={{ flex: 1, minWidth: 0, gap: 2, textDecoration: 'none', color: 'inherit' }}>
                  <span style={{ fontSize: 14 }}>
                    <strong>{i.from.name.split(' ')[0]}</strong> invited you{(newIds.has(i.id) || !i.seen) && <span className="status" style={{ marginLeft: 6, color: 'var(--accent)' }}>New</span>}
                  </span>
                  <span style={{ fontWeight: 600 }}>{o ? o.series.title : 'An event'}</span>
                  <span className="small">
                    {formatShort(parseKey(i.key).date)}
                    {o ? ` · ${formatTime(o.series.startTime)} · ${o.venue.name}` : ''}
                  </span>
                </Link>
                <button type="button" className="icon-btn" aria-label="Dismiss invitation" onClick={() => store.dismissInvite(i.id).catch(() => {})}>
                  ✕
                </button>
              </div>
            );
          })}
        </section>
      )}
      <InviteFriends handle={myHandle} />
      <section className="stack">
        <h2 className="overline">Find friends</h2>
        <form className="row" onSubmit={search} style={{ gap: 8 }}>
          <label className="search" style={{ flex: 1, minWidth: 0 }}>
            <Search size={18} />
            <span className="sr">Find friends by name, email, username or Instagram</span>
            <input type="search" style={{ minWidth: 0 }} enterKeyHint="search" autoCapitalize="none" autoCorrect="off" maxLength={254} placeholder="Name, email or @username" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button type="submit" className="btn primary" style={{ minHeight: 48 }} disabled={busy || query.trim().replace(/^@/, '').length < 2}>Search</button>
        </form>
        <span className="small">Instagram usernames work too. Emails need to be typed in full.</span>
        {found?.map((p) => {
          const asked = sentRequests.some((r) => r.id === p.id);
          const asksMe = requests.some((r) => r.id === p.id);
          return (
            <div key={p.id} className="card row" style={{ padding: '12px 14px', gap: 12 }}>
              <Avatar f={p} size={44} />
              <span className="stack" style={{ flex: 1, gap: 2, minWidth: 0, overflowWrap: 'anywhere' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</span>
                <span className="small">@{p.handle}</span>
                {p.instagram && <span className="small">Instagram: {p.instagram} (added by them, not checked)</span>}
              </span>
              {friends.some((f) => f.id === p.id) ? (
                <Link to={`/friends/${p.id}`} className="btn quiet" style={{ minHeight: 44, fontSize: 13, padding: '0 12px', textDecoration: 'none' }}>Friends</Link>
              ) : asksMe ? (
                <button type="button" className="btn primary" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} onClick={() => answer(p.id, true)}>Accept</button>
              ) : asked ? (
                <span className="small" style={{ fontWeight: 600 }}>Requested</span>
              ) : (
                <button type="button" className="btn primary" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} disabled={busy} aria-label={`Add ${p.name}`} onClick={() => add(p)}>Add</button>
              )}
            </div>
          );
        })}
        {note && <span className="small" role="status">{note}</span>}
        {myHandle && <span className="small">Your username is @{myHandle}. Change it in <Link to="/account">Account</Link>.</span>}
      </section>

      {requests.length > 0 && (
        <section className="stack">
          <h2 className="overline">Friend requests</h2>
          {requests.map((r) => (
            <div key={r.id} className="card row" style={{ padding: '12px 14px', gap: 12 }}>
              <Avatar f={r} size={44} />
              <span className="stack" style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{r.name}</span>
                <span className="small">@{r.handle}</span>
              </span>
              <button type="button" className="btn quiet" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} onClick={() => answer(r.id, false)}>
                Decline
              </button>
              <button type="button" className="btn primary" style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }} onClick={() => answer(r.id, true)}>
                Accept
              </button>
            </div>
          ))}
        </section>
      )}
      {sentRequests.length > 0 && (
        <p className="small">Waiting for {sentRequests.map((r) => r.name).join(', ')} to accept.</p>
      )}

      <section className="stack">
        <h2 className="overline">Friends are saving</h2>
        {feed.length === 0 && <p className="small">When friends save events, they show up here.</p>}
        {feed.map(({ o, fs, key }) => (
          <Link key={key} to={`/event/${key}`} className="card stack" style={{ textDecoration: 'none', gap: 8 }}>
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

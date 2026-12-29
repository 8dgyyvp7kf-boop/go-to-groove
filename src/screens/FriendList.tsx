import { Link, useNavigate, useParams } from 'react-router-dom';
import { parseKey, useStore } from '../state/store';
import { formatShort, formatTime, today } from '../lib/dates';
import { BottomNav, Avatar, Empty, useGoBack } from '../components/ui';
import { Back, Bookmark } from '../components/Icons';
import type { Occurrence, Plan } from '../types';

/** A friend's shared saved list, as the person sees it. */
export default function FriendList() {
  const { id } = useParams();
  const store = useStore();
  const { state, update, occurrence, friends } = store;
  const navigate = useNavigate();
  const goBack = useGoBack();
  const friend = friends.find((f) => f.id === id);
  const t = today();

  if (!friend) {
    return (
      <div className="screen">
        <main className="scroll">
          <Empty>This person isn't on your friends list.</Empty>
        </main>
        <BottomNav />
      </div>
    );
  }

  const first = friend.name.split(' ')[0];
  const items = Object.entries(friend.plans)
    .filter(([k]) => parseKey(k).date >= t)
    .map(([key, plan]) => ({ o: occurrence(key), plan }))
    .filter((x): x is { o: Occurrence; plan: Plan } => Boolean(x.o))
    .sort((a, b) => a.o.date.localeCompare(b.o.date));
  const going = items.filter((x) => x.plan === 'going').length;

  return (
    <div className="screen">
      <div style={{ flex: 'none', padding: '8px 12px 0' }}>
        <button type="button" className="icon-btn" aria-label="Back" onClick={goBack}>
          <Back />
        </button>
      </div>
      <main className="scroll" style={{ paddingTop: 4 }}>
        <div className="row" style={{ gap: 14 }}>
          <Avatar f={friend} size={64} />
          <div className="stack" style={{ gap: 3 }}>
            <h1 style={{ fontSize: 24 }}>{friend.name}'s picks</h1>
            <span className="muted">
              Your friend · {going} going · {items.length - going} interested
            </span>
          </div>
        </div>
        {friend.likes.length > 0 && (
          <div className="chips" style={{ gap: 6 }}>
            {friend.likes.map((l) => (
              <span key={l} className="tag" style={{ fontSize: 12, padding: '6px 10px', borderRadius: 14, background: 'var(--well)' }}>{l}</span>
            ))}
          </div>
        )}
        <section className="stack">
          <h2 className="overline">Coming up</h2>
          {items.map(({ o, plan }) => {
            const mine = state.plans[o.key];
            return (
              <div key={o.key} className="card row" style={{ padding: '12px 8px 12px 14px' }}>
                <Link to={`/event/${o.key}`} className="stack" style={{ flex: 1, minWidth: 0, gap: 4, textDecoration: 'none' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{formatShort(o.date)} · {formatTime(o.series.startTime)}</span>
                  <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25 }}>{o.series.title}</span>
                  <span className="muted">{o.venue.name} · {o.miles.toFixed(1)} mi from you</span>
                  <span className="status" style={{ alignSelf: 'flex-start', color: plan === 'going' ? 'var(--green)' : 'var(--muted)', background: plan === 'going' ? 'var(--green-bg)' : 'var(--well)' }}>
                    {first} is {plan}
                  </span>
                </Link>
                <button
                  type="button"
                  className={`btn${mine ? ' primary' : ''}`}
                  style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }}
                  aria-pressed={Boolean(mine)}
                  onClick={() =>
                    update((s) => {
                      const plans = { ...s.plans };
                      if (plans[o.key]) delete plans[o.key];
                      else plans[o.key] = 'interested';
                      return { ...s, plans };
                    })
                  }
                >
                  <Bookmark size={16} filled={Boolean(mine)} />
                  {mine ? 'Saved' : 'Save'}
                </button>
              </div>
            );
          })}
          {items.length === 0 && <Empty>{first} hasn't saved anything coming up.</Empty>}
        </section>
        <div className="card" style={{ background: 'var(--well)', border: 0, fontSize: 13, lineHeight: 1.5 }}>
          Distances are from <strong>your</strong> location. Only {first}'s friends can see this list. {first}'s location and hidden events are never shown.
        </div>
        {store.mode === 'live' && (
          <div className="grid2">
            <button
              type="button"
              className="btn quiet"
              style={{ fontSize: 14 }}
              onClick={() => confirm(`Remove ${friend.name} as a friend?`) && store.removeFriend(friend.id).then(() => navigate('/friends'))}
            >
              Remove friend
            </button>
            <button
              type="button"
              className="btn quiet"
              style={{ fontSize: 14, color: 'var(--danger)' }}
              onClick={() => confirm(`Block ${friend.name}? They won't be able to send you requests or see your list.`) && store.blockPerson(friend.id).then(() => navigate('/friends'))}
            >
              Block
            </button>
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
}

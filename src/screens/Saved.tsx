import { useState } from 'react';
import { Link } from 'react-router-dom';
import { friendsList, useStore } from '../state/store';
import { today } from '../lib/dates';
import { Avatar, Empty, EventCard, Screen, Segmented } from '../components/ui';
import { Bell, Bookmark, Chevron, Eye, EyeOff } from '../components/Icons';
import type { Occurrence, Plan } from '../types';

type Tab = 'going' | 'interested' | 'past';

const REMINDER_TEXT = { '1d': '1 day before', '3h': '3 hours before', '1h': '1 hour before' } as const;

export default function Saved() {
  const { state, update, occurrence } = useStore();
  const [tab, setTab] = useState<Tab>('going');
  const t = today();
  const saved = Object.entries(state.plans)
    .map(([key, plan]) => ({ o: occurrence(key), plan }))
    .filter((x): x is { o: Occurrence; plan: Plan } => Boolean(x.o))
    .sort((a, b) => a.o.date.localeCompare(b.o.date) || a.o.series.startTime.localeCompare(b.o.series.startTime));
  const upcoming = saved.filter((x) => x.o.date >= t);
  const inTab = (tb: Tab) => (tb === 'past' ? saved.filter((x) => x.o.date < t).reverse() : upcoming.filter((x) => x.plan === tb));
  const shown = upcoming.filter((x) => !state.hiddenFromFriends.includes(x.o.key)).length;
  const friends = friendsList(state);
  const shared = state.sharing === 'friends';

  const setPlan = (key: string, p: Plan | null) =>
    update((s) => {
      const plans = { ...s.plans };
      if (p) plans[key] = p;
      else delete plans[key];
      return { ...s, plans };
    });
  const toggleHidden = (key: string) =>
    update((s) => ({ ...s, hiddenFromFriends: s.hiddenFromFriends.includes(key) ? s.hiddenFromFriends.filter((k) => k !== key) : [...s.hiddenFromFriends, key] }));

  const count = (tb: Tab) => inTab(tb).length;

  return (
    <Screen>
      <div className="stack" style={{ gap: 2 }}>
        <h1>Saved</h1>
        <span className="muted" style={{ fontSize: 14 }}>
          {count('going')} going · {count('interested')} interested
        </span>
      </div>

      <section className="card stack" style={{ gap: 12, padding: 16 }}>
        <span id="vis" style={{ fontSize: 16, fontWeight: 600 }}>Who can see your saved events?</span>
        <Segmented
          label="Who can see your saved events?"
          options={[['private', 'Only me'], ['friends', 'Friends']]}
          value={state.sharing}
          onChange={(v) => update((s) => ({ ...s, sharing: v }))}
        />
        <span className="muted">
          {shared ? `Your friends can see ${shown} of your upcoming events, and whether you're going or interested.` : 'Only you can see your saved events.'}
        </span>
        {shared && (
          <div className="stack" style={{ borderTop: '1px solid #efede7', paddingTop: 12 }}>
            <Link to="/friends" className="row" style={{ minHeight: 44, textDecoration: 'none' }}>
              <span className="avatars">
                {friends.slice(0, 3).map((f) => <Avatar key={f.id} f={f} size={32} />)}
              </span>
              <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>Shared with your {friends.length} friends</span>
              <Chevron size={18} />
            </Link>
            <span className="small">Only friends you accept can see your list. Hide single events with the eye button. Your location is never shown.</span>
          </div>
        )}
      </section>

      <Segmented
        label="Saved events"
        options={[['going', `Going ${count('going')}`], ['interested', `Interested ${count('interested')}`], ['past', `Past ${count('past')}`]]}
        value={tab}
        onChange={setTab}
      />

      <div className="stack">
        {inTab(tab).map(({ o, plan }) => {
          const hidden = state.hiddenFromFriends.includes(o.key);
          const reminder = state.reminders[o.key] ?? '3h';
          const isPast = o.date < t;
          return (
            <div key={o.key} className="stack" style={{ gap: 6, opacity: shared && hidden ? 0.75 : 1 }}>
              <EventCard
                o={o}
                extra={
                  <>
                    {plan === 'going' && !isPast && reminder !== 'off' && (
                      <span className="note">
                        <Bell size={14} />
                        Reminder {REMINDER_TEXT[reminder]}
                      </span>
                    )}
                    {shared && hidden && <span className="small" style={{ fontWeight: 600 }}>Hidden from friends</span>}
                  </>
                }
              />
              <div className="row" style={{ gap: 6 }}>
                {!isPast && (
                  <div className="grid2" role="group" aria-label={`Your plans for ${o.series.title}`} style={{ flex: 1, gap: 6 }}>
                    <button type="button" className={`btn quiet${plan === 'interested' ? ' primary' : ''}`} style={{ minHeight: 44, fontSize: 13 }} aria-pressed={plan === 'interested'} onClick={() => setPlan(o.key, 'interested')}>
                      Interested
                    </button>
                    <button type="button" className={`btn quiet${plan === 'going' ? ' primary' : ''}`} style={{ minHeight: 44, fontSize: 13 }} aria-pressed={plan === 'going'} onClick={() => setPlan(o.key, 'going')}>
                      Going
                    </button>
                  </div>
                )}
                {shared && !isPast && (
                  <button type="button" className="icon-btn" aria-pressed={hidden} aria-label={hidden ? `Show ${o.series.title} to friends` : `Hide ${o.series.title} from friends`} onClick={() => toggleHidden(o.key)}>
                    {hidden ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                )}
                <button type="button" className="icon-btn" aria-label={`Remove ${o.series.title} from saved`} onClick={() => setPlan(o.key, null)} style={{ marginLeft: isPast ? 'auto' : 0 }}>
                  <Bookmark size={20} filled />
                </button>
              </div>
            </div>
          );
        })}
        {count(tab) === 0 && (
          <Empty>
            {tab === 'past' ? 'Events you saved will move here once they are over.' : <>Nothing here yet. Open any event on <Link to="/">Discover</Link> and tap {tab === 'going' ? 'Going' : 'Interested'}.</>}
          </Empty>
        )}
      </div>
    </Screen>
  );
}

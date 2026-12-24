// Pick friends on Go to Groove and invite them to one date of an event. They see it in their Friends tab.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store';
import { Avatar } from './ui';
import type { Occurrence } from '../types';

export default function InviteToEvent({ o, onClose }: { o: Occurrence; onClose: () => void }) {
  const store = useStore();
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const live = store.mode === 'live';
  const signedIn = !live || Boolean(store.account);
  const friends = store.friends;

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const send = async () => {
    setError('');
    setBusy(true);
    try {
      await store.sendInvites(o.key, chosen);
      const names = friends.filter((f) => chosen.includes(f.id)).map((f) => f.name.split(' ')[0]);
      setDone(`Invite sent to ${names.length > 2 ? `${names.length} friends` : names.join(' and ')}. They'll see it in their Friends tab.`);
      setChosen([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't send. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack" style={{ gap: 12 }}>
      <div className="between" style={{ alignItems: 'center' }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>Invite friends</span>
        <button type="button" className="link-btn" onClick={onClose}>Close</button>
      </div>
      {!signedIn ? (
        <span className="muted">
          <Link to="/signin">Sign in</Link> to invite your friends on Go to Groove. You can also use Share to send the link by text or email.
        </span>
      ) : friends.length === 0 ? (
        <span className="muted">
          You haven't added friends yet. Add them in the <Link to="/friends">Friends tab</Link>, or use Share to send the link by text or email.
        </span>
      ) : (
        <>
          <span className="small">Choose who to invite to this date. They'll see it in their Friends tab.</span>
          <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 6 }} aria-label="Your friends">
            {friends.map((f) => {
              const on = chosen.includes(f.id);
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    className={`choice${on ? ' on' : ''}`}
                    style={{ width: '100%', display: 'flex', flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center', gap: 10, minHeight: 52, padding: '8px 14px', textAlign: 'left' }}
                    onClick={() => toggle(f.id)}
                  >
                    <Avatar f={f} size={34} />
                    <span style={{ flex: 1, fontWeight: 600 }}>{f.name}</span>
                    <span aria-hidden="true">{on ? '✓' : ''}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</span>}
          {done && <span role="status" style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600 }}>{done}</span>}
          <button type="button" className="btn primary" disabled={busy || chosen.length === 0} onClick={send}>
            {busy ? 'Sending…' : chosen.length ? `Send invite${chosen.length > 1 ? 's' : ''} (${chosen.length})` : 'Choose friends to invite'}
          </button>
        </>
      )}
    </div>
  );
}

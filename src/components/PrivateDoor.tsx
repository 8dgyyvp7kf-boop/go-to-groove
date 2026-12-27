import { useState } from 'react';
import { useStore } from '../state/store';

/** Asks for a private event's password. Shown when an event can't be found, because it may be private. */
export default function PrivateDoor({ seriesId, knownPrivate }: { seriesId: string; knownPrivate?: boolean }) {
  const store = useStore();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (!(await store.openPrivate(seriesId, password))) setError("That password isn't right. Check with the person who invited you.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card stack" style={{ gap: 12 }} onSubmit={open}>
      <span style={{ fontSize: 17, fontWeight: 600 }}>{knownPrivate ? 'This is a private event' : 'Private event?'}</span>
      <span className="muted" style={{ lineHeight: 1.5 }}>
        {knownPrivate
          ? 'Enter the password the organizer gave you to see it.'
          : "We couldn't find this event. It may have been removed, or it's private. If you were given a password, enter it here."}
      </span>
      <label className="lbl">
        Password
        <input className="field" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <button type="submit" className="btn primary" disabled={busy || password.length === 0}>{busy ? 'Checking…' : 'Open event'}</button>
      {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</span>}
    </form>
  );
}

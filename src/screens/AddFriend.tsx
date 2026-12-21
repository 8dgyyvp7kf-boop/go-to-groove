import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useStore } from '../state/store';
import { Screen } from '../components/ui';

/** Opened from an invite link: sends a friend request to the person who shared it. */
export default function AddFriend() {
  const { handle = '' } = useParams();
  const store = useStore();
  const [note, setNote] = useState('Sending your friend request…');
  const sent = useRef(false);
  const ready = store.mode === 'live' && Boolean(store.account?.profile);

  useEffect(() => {
    if (!ready || sent.current) return;
    sent.current = true;
    if (store.account?.profile?.handle === handle.toLowerCase()) return setNote("That's your own invite link. Share it with friends.");
    store.sendRequest(handle).then(setNote, (e) => setNote(e instanceof Error ? e.message : String(e)));
  }, [ready, handle, store]);

  if (store.mode === 'live' && !store.account) return <Navigate to={`/signin?next=/add/${encodeURIComponent(handle)}`} replace />;
  return (
    <Screen>
      <h1>Add friend</h1>
      <p role="status">{store.mode === 'demo' ? 'Invites work once the app is connected to its database.' : note}</p>
      <Link to="/friends" className="btn primary" style={{ textDecoration: 'none' }}>Go to Friends</Link>
    </Screen>
  );
}

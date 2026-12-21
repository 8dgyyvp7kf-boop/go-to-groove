import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../state/store';
import { Screen } from '../components/ui';
import * as remote from '../data/remote';

/**
 * Opened from the invitation we send an organizer: shows whose listings these are,
 * then, once they're signed in, makes them the owner so they can manage them.
 */
export default function Claim() {
  const { code = '' } = useParams();
  const store = useStore();
  const navigate = useNavigate();
  const live = store.mode === 'live';
  const [preview, setPreview] = useState<remote.ClaimPreview | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!live) return;
    remote.claimPreview(code).then(setPreview, (e) => setError(e instanceof Error ? e.message : String(e)));
  }, [live, code]);

  const claim = async () => {
    setBusy(true);
    setError('');
    try {
      await store.claimOrganizer(code);
      navigate('/org', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  let body;
  if (!live) {
    body = <p>Claim links work once the app is connected to its database.</p>;
  } else if (preview === undefined && !error) {
    body = <p role="status">Checking your link…</p>;
  } else if (!preview) {
    body = <p>This link isn't valid. Check you copied all of it, or reply to the email you got and we'll send a new one.</p>;
  } else if (preview.claimed) {
    body = (
      <>
        <p>The listings for <strong>{preview.name}</strong> have already been claimed.</p>
        <p className="muted">If that wasn't you, reply to the email you got and we'll sort it out.</p>
      </>
    );
  } else {
    const n = preview.events;
    body = (
      <>
        <p style={{ lineHeight: 1.5 }}>
          We've listed {n === 1 ? '1 event' : `${n} events`} for <strong>{preview.name}</strong> on Go to Groove, using the details on your website.
          Claim them to correct anything, add new events, and get a verified badge. It's free.
        </p>
        {store.account ? (
          <button type="button" className="btn primary big" onClick={claim} disabled={busy}>
            {busy ? 'Claiming…' : `Claim ${preview.name}`}
          </button>
        ) : (
          <Link to={`/signin?next=/claim/${encodeURIComponent(code)}`} className="btn primary big" style={{ textDecoration: 'none' }}>
            Sign in to claim
          </Link>
        )}
        <p className="small">Not yours, or want them taken down? Reply to the email you got and we'll remove them.</p>
      </>
    );
  }

  return (
    <Screen>
      <h1>Claim your listings</h1>
      {body}
      {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
    </Screen>
  );
}

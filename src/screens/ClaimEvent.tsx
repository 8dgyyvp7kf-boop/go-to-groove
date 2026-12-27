// Take over an organizer's listings from one of their event pages: sign in, tap once, done.
// An email at the organizer's own website (or its public email) also earns the Verified check.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/store';
import * as remote from '../data/remote';
import { forgetOrganizerCard, useOrganizerCard } from '../components/HostedBy';
import { Screen, useGoBack } from '../components/ui';
import { Back, Verified } from '../components/Icons';

export default function ClaimEvent() {
  const { orgId = '' } = useParams();
  const [params] = useSearchParams();
  const from = params.get('from');
  const store = useStore();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const live = store.mode === 'live';
  const card = useOrganizerCard(orgId);
  const [host, setHost] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<'verified' | 'claimed' | null>(null);

  useEffect(() => {
    if (!live) return setHost(card?.website ? card.website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : null);
    remote
      .claimHint(orgId)
      .then((h) => {
        setHost(h?.host ?? null);
        setEmailHint(h?.email_hint ?? null);
      })
      .catch(() => {});
  }, [live, orgId, card?.website]);
  // The main address people's emails end in: "la.smorgasburg.com" -> "smorgasburg.com". Either one counts.
  const shownHost = host ? host.split('.').slice(-2).join('.') : null;

  const here = `/claim-event/${orgId}${from ? `?from=${encodeURIComponent(from)}` : ''}`;
  const email = store.account?.email ?? '';
  const emailMatches = Boolean(host && email && (host === email.split('@')[1]?.toLowerCase() || host.endsWith(`.${email.split('@')[1]?.toLowerCase()}`)));

  const claim = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await store.claimListing(orgId);
      forgetOrganizerCard(orgId);
      setDone(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const verifiedHow = (
    <div className="info" role="note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <Verified size={20} />
      <span>
        <strong>How to get the Verified check:</strong> sign in with an email at your own website{shownHost ? <> (anything ending in <strong>@{shownHost}</strong>)</> : ''}, or with the
        public email listed on your website{emailHint ? <> (<strong>{emailHint}</strong>)</> : ''}. You'll get the check the moment you claim. Claiming with any other email works too, just without the check.
      </span>
    </div>
  );

  let body;
  if (done) {
    body = (
      <>
        <h1>{done === 'verified' ? "You're in, and verified" : "You're in"}</h1>
        <p>
          The listings for <strong>{card?.name ?? 'your organization'}</strong> are now yours. Edit them, add photos and post new events from your organizer page.
        </p>
        {done === 'verified' ? (
          <p className="row" style={{ gap: 6 }}><Verified size={18} /> Your listings show the Verified check.</p>
        ) : (
          <div className="info" role="note">
            <strong>Want the Verified check?</strong> It goes to accounts signed in with an email at your own website{shownHost ? <> (@{shownHost})</> : ''} or your website's public
            email. Write to rob@gotogroove.com from that address and we'll move your listings to it.
          </div>
        )}
        <Link to="/org" className="btn primary big" style={{ textDecoration: 'none' }}>Go to your organizer page</Link>
      </>
    );
  } else if (!card) {
    body = <p role="status">Loading…</p>;
  } else if (card.claimed) {
    body = (
      <>
        <h1>Already claimed</h1>
        <p>The listings for <strong>{card.name}</strong> have already been claimed. If that wasn't you, write to rob@gotogroove.com and we'll sort it out.</p>
      </>
    );
  } else {
    body = (
      <>
        <h1>Claim {card.name}</h1>
        <p>
          Take over every Go to Groove listing for <strong>{card.name}</strong>. It's free. You'll be able to edit details, add photos, post new events and see who's
          interested.
        </p>
        {verifiedHow}
        {live && !store.account ? (
          <Link to={`/signin?next=${encodeURIComponent(here)}`} className="btn primary big" style={{ textDecoration: 'none' }}>
            Sign in to claim
          </Link>
        ) : (
          <>
            {live && (
              <p className="small" style={{ margin: 0 }}>
                Signed in as <strong>{email}</strong>
                {emailMatches ? ' · this email gets the Verified check' : ''}.
              </p>
            )}
            {error && <div className="info" role="alert" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
            <button type="button" className="btn primary big" disabled={busy} onClick={claim}>
              {busy ? 'Claiming…' : `Yes, claim ${card.name}`}
            </button>
          </>
        )}
        <p className="small" style={{ margin: 0 }}>Only claim listings for an organization you work for or represent.</p>
      </>
    );
  }

  return (
    <Screen nav={false}>
      <button type="button" className="icon-btn" aria-label="Back" onClick={() => (from ? navigate(`/event/${from}`) : goBack())}>
        <Back />
      </button>
      {body}
    </Screen>
  );
}

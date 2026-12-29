import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BottomNav, useGoBack } from '../components/ui';
import { useStore } from '../state/store';
import { Back } from '../components/Icons';

/** Every organizer is a venue, an artist or an event promoter; event pages say which one added the event. */
const ROLES: [string, string, string][] = [
  ['venue', 'Venue', 'Bars, clubs, halls, theaters, studios, galleries'],
  ['artist', 'Artist or band', 'Musicians, DJs, performers'],
  ['promoter', 'Event promoter', 'Events at one or many venues'],
];
const METHODS: [string, string, string][] = [
  ['email', "Email at your website's address", "We send a code to an address at your website's domain."],
  ['phone', 'Call your public phone number', 'We call the number listed for you with a code.'],
  ['social', 'Post from your official social account', 'Share a one-time code from the account linked on your website.'],
];

export default function OrgSignup() {
  const store = useStore();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('venue');
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [method, setMethod] = useState('email');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (store.organizer) return <Navigate to="/org" replace />;
  if (store.mode === 'live' && !store.account) return <Navigate to="/signin?next=/org/signup" replace />;

  const next = async () => {
    setError('');
    if (step === 2) {
      if (!name.trim()) return setError('Add the name people know you by.');
      if (website && !/^https?:\/\/\S+\.\S+/.test(website)) return setError('Websites start with https://');
    }
    if (step < 3) return setStep(step + 1);
    setBusy(true);
    try {
      await store.becomeOrganizer({ name, role, website: website || undefined, verificationMethod: method, verificationNote: note || undefined });
      navigate('/org', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <div style={{ flex: 'none', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 14, borderBottom: '1px solid var(--line)' }}>
        <div className="between" style={{ alignItems: 'center' }}>
          <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={() => (step > 1 ? setStep(step - 1) : goBack())}>
            <Back />
          </button>
          <span style={{ fontFamily: 'var(--display)', fontSize: 15, fontWeight: 700 }}>Go to Groove for organizers</span>
          <span className="muted" style={{ width: 34, textAlign: 'right' }}>{step}/3</span>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div className="progress" aria-hidden="true">
            {[1, 2, 3].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}
          </div>
          <div className="progress" style={{ fontSize: 11, fontWeight: 600 }}>
            {['About you', 'Your details', 'Verify'].map((l, i) => (
              <b key={l} style={{ fontWeight: 600, color: i < step ? 'var(--accent)' : 'var(--faint)' }}>{l}</b>
            ))}
          </div>
        </div>
      </div>

      <main className="scroll" style={{ paddingTop: 22 }}>
        {step === 1 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h1 style={{ fontSize: 26 }}>List your events for free</h1>
              <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Reach people nearby who are looking for what you host. What best describes you?</p>
            </div>
            <div className="grid2" style={{ gap: 10 }} role="radiogroup" aria-label="What best describes you">
              {ROLES.map(([id, label, sub]) => (
                <button key={id} type="button" role="radio" aria-checked={role === id} className={`choice${role === id ? ' on' : ''}`} onClick={() => setRole(id)} style={{ minHeight: 76 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
                  <span className="small" style={{ color: 'var(--muted-2)' }}>{sub}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h1 style={{ fontSize: 26 }}>Your details</h1>
              <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>This is how you'll appear on your listings.</p>
            </div>
            <label className="lbl">Name people know you by<input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" /></label>
            <label className="lbl">Website or main social page (optional)<input className="field" type="url" placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </>
        )}
        {step === 3 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h1 style={{ fontSize: 26 }}>Verify you run {name || 'this'}</h1>
              <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>So no one else can post as you. You can list events right away; a Verified badge appears once we've checked.</p>
            </div>
            <div className="stack" role="radiogroup" aria-label="Verification method">
              {METHODS.map(([id, label, sub]) => (
                <button key={id} type="button" role="radio" aria-checked={method === id} className={`choice${method === id ? ' on' : ''}`} onClick={() => setMethod(id)}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
                  <span className="muted" style={{ lineHeight: 1.4 }}>{sub}</span>
                </button>
              ))}
            </div>
            <label className="lbl">Anything that helps us check (optional)<textarea className="field" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example, the email or phone number to use" /></label>
          </>
        )}
        {error && <div className="info" role="alert" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
      </main>
      <div className="footer" style={{ flexDirection: 'column', gap: 10 }}>
        <button type="button" className="btn primary big" style={{ width: '100%' }} disabled={busy} onClick={next}>
          {step < 3 ? 'Continue' : busy ? 'Sending…' : 'Send for verification'}
        </button>
        <span className="small" style={{ textAlign: 'center' }}>Free to list. By continuing you agree to the <Link to="/terms">Terms</Link>.</span>
      </div>
      <BottomNav />
    </div>
  );
}

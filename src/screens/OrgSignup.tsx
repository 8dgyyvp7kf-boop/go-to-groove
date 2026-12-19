import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import { Back } from '../components/Icons';

const ROLES: [string, string, string][] = [
  ['artist', 'Artist or band', 'Shows and tours'],
  ['venue', 'Venue', 'Bars, clubs, halls, theaters'],
  ['promoter', 'Promoter', 'Events at many venues'],
  ['fitness', 'Fitness studio', 'Classes and instructors'],
  ['gallery', 'Gallery or museum', 'Openings and exhibits'],
  ['community', 'Community group', 'Nonprofits, clubs, meetups'],
];
const MATCHES = [
  { name: 'The Blue Room', sub: 'Bar & lounge', events: 'Imported events waiting for you' },
  { name: 'Blue Room Studios', sub: 'Rehearsal space', events: 'No events yet' },
];
const METHODS: [string, string, string][] = [
  ['email', "Email at your venue's website", "We send a code to an address ending in your website's domain."],
  ['phone', 'Call the listed phone number', "We call the venue's public number with a code."],
  ['social', 'Post from your official social account', 'Share a one-time code from the account linked on your website.'],
];

export default function OrgSignup() {
  const { update } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('venue');
  const [match, setMatch] = useState(0);
  const [method, setMethod] = useState('email');

  const finish = () => {
    update((s) => ({ ...s, organizerSignedUp: true }));
    navigate('/org');
  };

  return (
    <div className="screen">
      <div style={{ flex: 'none', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 14, borderBottom: '1px solid var(--line)' }}>
        <div className="between" style={{ alignItems: 'center' }}>
          <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={() => (step > 1 ? setStep(step - 1) : navigate(-1))}>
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
            {['Account', 'Claim profile', 'Verify'].map((l, i) => (
              <b key={l} style={{ fontWeight: 600, color: i < step ? 'var(--ink)' : 'var(--faint)' }}>{l}</b>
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
            <div className="grid2" style={{ gap: 10 }}>
              {ROLES.map(([id, label, sub]) => (
                <button key={id} type="button" className={`choice${role === id ? ' on' : ''}`} aria-pressed={role === id} onClick={() => setRole(id)} style={{ minHeight: 76 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
                  <span className="small" style={{ color: 'var(--muted-2)' }}>{sub}</span>
                </button>
              ))}
            </div>
            <div className="stack" style={{ gap: 12 }}>
              <label className="lbl">Your name<input className="field" type="text" autoComplete="name" /></label>
              <label className="lbl">Work email<input className="field" type="email" autoComplete="email" /></label>
              <label className="lbl">Password<input className="field" type="password" autoComplete="new-password" /></label>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h1 style={{ fontSize: 26 }}>Find your profile</h1>
              <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Your venue may already be listed from imported events. Claim it to manage those events yourself.</p>
            </div>
            <label className="lbl">
              Search venues and artists
              <input className="field" type="search" defaultValue="Blue Room" />
            </label>
            {MATCHES.map((m, i) => (
              <div key={m.name} className="choice row" style={{ borderColor: match === i ? 'var(--ink)' : undefined, flexDirection: 'row' }}>
                <span className="stack" style={{ flex: 1, gap: 3 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{m.name}</span>
                  <span className="muted">{m.sub}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--blue)' }}>{m.events}</span>
                </span>
                <button type="button" className={`btn${match === i ? ' primary' : ''}`} style={{ minHeight: 44, fontSize: 14 }} aria-pressed={match === i} onClick={() => setMatch(i)}>
                  {match === i ? 'Selected' : 'Claim'}
                </button>
              </div>
            ))}
            <button type="button" className="btn quiet" style={{ borderStyle: 'dashed' }} onClick={() => setStep(3)}>
              Not listed? Create a new profile
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h1 style={{ fontSize: 26 }}>Verify you run {MATCHES[match].name}</h1>
              <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>So no one else can post as you. Pick one way to confirm.</p>
            </div>
            <div className="stack" role="radiogroup" aria-label="Verification method">
              {METHODS.map(([id, label, sub]) => (
                <button key={id} type="button" role="radio" aria-checked={method === id} className={`choice${method === id ? ' on' : ''}`} onClick={() => setMethod(id)}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
                  <span className="muted" style={{ lineHeight: 1.4 }}>{sub}</span>
                </button>
              ))}
            </div>
            <div className="info">Most checks finish within a minute. If we can't confirm automatically, our team reviews it within [REVIEW TIME].</div>
          </>
        )}
      </main>
      <div className="footer" style={{ flexDirection: 'column', gap: 10 }}>
        <button type="button" className="btn primary big" style={{ width: '100%' }} onClick={() => (step < 3 ? setStep(step + 1) : finish())}>
          {step < 3 ? 'Continue' : 'Send verification'}
        </button>
        <span className="small" style={{ textAlign: 'center' }}>Free to list. By continuing you agree to the [ORGANIZER TERMS].</span>
      </div>
    </div>
  );
}

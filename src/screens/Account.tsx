import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import { config } from '../lib/config';
import { Screen, Segmented } from '../components/ui';
import { Chevron } from '../components/Icons';
import PicturePicker from '../components/PicturePicker';
import { initialsOf } from '../data/remote';

function Row({ to, label, sub }: { to: string; label: string; sub?: string }) {
  return (
    <Link to={to} className="row" style={{ minHeight: 52, textDecoration: 'none', gap: 12, borderBottom: '1px solid var(--line)' }}>
      <span className="stack" style={{ flex: 1, gap: 2 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
        {sub && <span className="small">{sub}</span>}
      </span>
      <Chevron size={18} />
    </Link>
  );
}

/** Profile, privacy and settings. */
export default function Account() {
  const store = useStore();
  const { account, state, update } = store;
  const navigate = useNavigate();
  const profile = account?.profile;
  const [name, setName] = useState(profile?.displayName ?? '');
  const [handle, setHandle] = useState(profile?.handle ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.displayName === profile.handle ? '' : profile.displayName);
      setHandle(profile.handle);
    }
  }, [profile]);

  const saveProfile = async () => {
    setBusy(true);
    setNote('');
    try {
      await store.saveProfile({ displayName: name, handle });
      setNote('Saved.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That didn't save.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const sure = confirm('Delete your account? Your saved events, friends and any organizer listings are deleted for good. This cannot be undone.');
    if (!sure) return;
    setBusy(true);
    try {
      await store.deleteAccount();
      navigate('/', { replace: true });
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That didn't work. Try again.");
      setBusy(false);
    }
  };

  return (
    <Screen>
      <h1>Account</h1>

      {store.mode === 'demo' && (
        <div className="info">
          You're trying a preview of Go to Groove: real Los Angeles events, with made-up friends. Accounts work once the app is connected to its database.
        </div>
      )}

      {store.mode === 'live' && !account && (
        <div className="card stack" style={{ gap: 12 }}>
          <span className="muted" style={{ lineHeight: 1.5 }}>Sign in to keep your saved events on every device and share them with friends.</span>
          <Link to="/signin?next=/account" className="btn primary" style={{ textDecoration: 'none' }}>Sign in</Link>
        </div>
      )}

      {account && (
        <section className="stack" style={{ gap: 12 }}>
          <span className="small">Signed in as {account.email}</span>
          {profile && (
            <PicturePicker
              value={profile.avatarUrl}
              initials={initialsOf(profile.displayName)}
              color={profile.color}
              label="profile picture"
              onPick={store.setProfilePicture}
            />
          )}
          <label className="lbl">Your name<input className="field" value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} /></label>
          <label className="lbl">
            Username (friends add you with this)
            <input className="field" value={handle} autoCapitalize="none" autoCorrect="off" maxLength={30} onChange={(e) => setHandle(e.target.value.toLowerCase())} />
          </label>
          <button type="button" className="btn" disabled={busy} onClick={saveProfile}>Save</button>
          {note && <span className="small" role="status">{note}</span>}
        </section>
      )}

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="overline">Privacy</h2>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Who can see your saved events?</span>
        <Segmented
          label="Who can see your saved events"
          value={state.sharing}
          onChange={(v) => update((s) => ({ ...s, sharing: v }))}
          options={[['private', 'Only me'], ['friends', 'Friends']]}
        />
        <span className="small">Never the public. Your location is never shared.</span>
      </section>

      <section className="stack" style={{ gap: 0 }}>
        <Row to="/location" label="Location" sub={state.location?.label ?? (store.mode === 'demo' ? 'Sample area' : 'Not set')} />
        <Row to="/welcome" label="Your genres" sub={state.myGenres.length ? `${state.myGenres.length} chosen` : 'None chosen'} />
        <Row to={store.organizer ? '/org' : '/org/signup'} label={store.organizer ? `Organizer: ${store.organizer.name}` : 'List your events'} sub={store.organizer ? undefined : 'Free for artists, venues and promoters'} />
        <Row to="/privacy" label="Privacy Policy" />
        <Row to="/terms" label="Terms of Use" />
        <a href={`mailto:${config.contactEmail}`} className="row" style={{ minHeight: 52, textDecoration: 'none', borderBottom: '1px solid var(--line)' }}>
          <span style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>Contact us</span>
          <Chevron size={18} />
        </a>
        <a href="tel:+15209900981" className="row" style={{ minHeight: 52, textDecoration: 'none', borderBottom: '1px solid var(--line)' }}>
          <span className="stack" style={{ flex: 1, gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Call us</span>
            <span className="small">{config.companyPhone}</span>
          </span>
          <Chevron size={18} />
        </a>
      </section>

      {account && (
        <section className="stack">
          <button type="button" className="btn" onClick={() => store.signOut().then(() => navigate('/'))}>Sign out</button>
          <button type="button" className="btn quiet" style={{ color: 'var(--danger)' }} disabled={busy} onClick={remove}>Delete account</button>
        </section>
      )}
      {store.mode === 'demo' && (
        <button type="button" className="btn quiet" onClick={() => { store.reset(); navigate('/welcome'); }}>Start over with fresh sample data</button>
      )}
    </Screen>
  );
}

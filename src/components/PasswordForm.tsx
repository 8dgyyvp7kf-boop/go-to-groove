// Set or change the password used for "Password" sign-in. Signing in with an emailed code always works too.
import { useState, type FormEvent } from 'react';
import { useStore } from '../state/store';

export default function PasswordForm() {
  const store = useStore();
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setNote('');
    setError('');
    if (pw !== again) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      await store.setPassword(pw);
      setPw('');
      setAgain('');
      setNote('Password saved. Next time you can sign in with your email and this password, or with a code.');
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stack" style={{ gap: 10 }} onSubmit={save}>
      <h2 className="overline">Password</h2>
      <span className="small">Optional. Set one to sign in without waiting for a code. Use at least 8 characters.</span>
      <label className="lbl">
        New password
        <input className="field" type="password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} />
      </label>
      <label className="lbl">
        Type it again
        <input className="field" type="password" autoComplete="new-password" minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} />
      </label>
      {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</span>}
      {note && <span role="status" className="small" style={{ color: 'var(--accent)', fontWeight: 600 }}>{note}</span>}
      <button type="submit" className="btn" disabled={busy || pw.length < 8 || !again}>{busy ? 'Saving…' : 'Save password'}</button>
    </form>
  );
}

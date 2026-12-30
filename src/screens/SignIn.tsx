import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { BottomNav, useGoBack } from '../components/ui';
import { useStore } from '../state/store';
import { Back } from '../components/Icons';

/** Sign in or sign up with an email code, or sign in with a password the person set in Account. */
export default function SignIn() {
  const store = useStore();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [params] = useSearchParams();
  const next = params.get('next')?.startsWith('/') ? params.get('next')! : '/';
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [method, setMethod] = useState<'code' | 'password'>('code');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (store.mode === 'demo') return <Navigate to="/account" replace />;
  if (store.account) return <Navigate to={next} replace />;

  const run = async (e: FormEvent, fn: () => Promise<void>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <main className="scroll" style={{ gap: 20 }}>
        <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={goBack}>
          <Back />
        </button>
        <div className="stack" style={{ gap: 6 }}>
          <h1>{sent ? 'Check your email' : 'Sign in'}</h1>
          <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
            {sent
              ? `We sent a 6-digit code to ${email}. It works for 1 hour.`
              : method === 'code'
                ? "New here? This creates your account. We'll email you a 6-digit code."
                : 'Use the password you set in your account.'}
          </p>
        </div>
        {!sent && (
          <div className="segmented" role="radiogroup" aria-label="How to sign in">
            {([['code', 'Email me a code'], ['password', 'Password']] as const).map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={method === id} className={method === id ? 'on' : ''} onClick={() => { setMethod(id); setError(''); }}>
                {label}
              </button>
            ))}
          </div>
        )}
        {!sent && method === 'password' ? (
          <form className="stack" onSubmit={(e) => run(e, async () => { await store.signInWithPassword(email, password); navigate(next, { replace: true }); })}>
            <label className="lbl">
              Email
              <input className="field" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="lbl">
              Password
              <input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button type="submit" className="btn primary big" disabled={busy || !email.includes('@') || password.length < 8}>{busy ? 'Signing in…' : 'Sign in'}</button>
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => { setMethod('code'); setError(''); }}>
              Forgot it, or no password yet? Sign in with a code
            </button>
            <span className="small">After signing in with a code, you can set a new password in Account.</span>
          </form>
        ) : !sent ? (
          <form className="stack" onSubmit={(e) => run(e, async () => { await store.sendCode(email); setSent(true); })}>
            <label className="lbl">
              Email
              <input className="field" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="submit" className="btn primary big" disabled={busy || !email.includes('@')}>{busy ? 'Sending…' : 'Email me a code'}</button>
          </form>
        ) : (
          <form className="stack" onSubmit={(e) => run(e, async () => { await store.verifyCode(email, code); navigate(next, { replace: true }); })}>
            <label className="lbl">
              Code
              <input
                className="field"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={8}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                style={{ fontSize: 22, letterSpacing: '0.3em' }}
              />
            </label>
            <button type="submit" className="btn primary big" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Sign in'}</button>
            <button type="button" className="link-btn" onClick={() => { setSent(false); setCode(''); }}>Use a different email</button>
          </form>
        )}
        {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
        <p className="small" style={{ lineHeight: 1.5 }}>
          By continuing you agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </main>
      <BottomNav />
    </div>
  );
}

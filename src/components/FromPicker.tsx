import { useState } from 'react';
import { useStore } from '../state/store';
import { currentPosition, placeName } from '../lib/location';
import { placeForZip } from '../lib/zip';

/** "From: Current location | ZIP code": where distances are measured from. */
export default function FromPicker() {
  const { state, setLocation } = useStore();
  const isZip = state.location?.label.startsWith('ZIP ') ?? false;
  const [mode, setMode] = useState<'here' | 'zip'>(isZip ? 'zip' : 'here');
  const [zip, setZip] = useState(isZip ? state.location!.label.slice(4) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (f: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await f();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const useHere = () =>
    run(async () => {
      const p = await currentPosition();
      setLocation({ ...p, label: await placeName(p.lat, p.lng) });
    });
  const useZip = () => run(async () => setLocation(await placeForZip(zip)));

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="segmented" role="radiogroup" aria-label="Measure distance from">
        <button type="button" role="radio" aria-checked={mode === 'here'} className={mode === 'here' ? 'on' : ''} onClick={() => { setMode('here'); useHere(); }}>
          Current location
        </button>
        <button type="button" role="radio" aria-checked={mode === 'zip'} className={mode === 'zip' ? 'on' : ''} onClick={() => setMode('zip')}>
          ZIP code
        </button>
      </div>
      {mode === 'zip' && (
        <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); useZip(); }}>
          <input
            className="field"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            placeholder="Enter ZIP code, e.g. 90292"
            aria-label="ZIP code"
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))}
            style={{ flex: 1, fontSize: 17 }}
          />
          <button type="submit" className="btn primary" disabled={busy || zip.length !== 5}>
            {busy ? '…' : 'Use'}
          </button>
        </form>
      )}
      <span className="small" role="status">
        {busy ? 'Finding…' : state.location ? <>Measuring from <b style={{ color: 'var(--ink)' }}>{state.location.label}</b></> : 'Choose where to measure from.'}
      </span>
      {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
    </div>
  );
}

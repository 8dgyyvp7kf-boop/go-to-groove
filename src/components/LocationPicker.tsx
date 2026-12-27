import { useEffect, useState } from 'react';
import { useStore } from '../state/store';
import { canSearchPlaces, currentPosition, placeName, searchPlaces, type Found } from '../lib/location';
import { Pin, Search } from './Icons';
import { LA_AREAS } from '../data/losAngeles';
import { placeForZip } from '../lib/zip';

/** Sets where the person searches from: their device location, or a place they search for. */
export default function LocationPicker({ onDone }: { onDone?: () => void }) {
  const { setLocation, state } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Found[]>([]);
  const [zip, setZip] = useState('');

  useEffect(() => {
    if (query.trim().length < 2 || !canSearchPlaces()) return setResults([]);
    const timer = setTimeout(() => {
      searchPlaces(query, { near: state.location ?? undefined }).then(setResults).catch((e) => setError(e instanceof Error ? e.message : String(e)));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, state.location]);

  const useDevice = async () => {
    setBusy(true);
    setError('');
    try {
      const p = await currentPosition();
      setLocation({ ...p, label: await placeName(p.lat, p.lng) });
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h2 style={{ fontSize: 22 }}>Where are you?</h2>
        <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>We show events nearest to you first. We use your location to find events, don't save it with your account, and never show it to friends.</p>
      </div>
      <button type="button" className="btn primary big" onClick={useDevice} disabled={busy}>
        <Pin size={18} /> {busy ? 'Finding you…' : 'Use my current location'}
      </button>
      {canSearchPlaces() && (
        <>
          <span className="small" style={{ textAlign: 'center' }}>or</span>
          <label className="search">
            <Search size={18} />
            <span className="sr">Search for a city or neighborhood</span>
            <input type="search" placeholder="Search for a city or neighborhood" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {results.length > 0 && (
            <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 4 }} aria-label="Places">
              {results.map((r) => (
                <li key={`${r.lat},${r.lng}`}>
                  <button
                    type="button"
                    className="btn quiet"
                    style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', fontSize: 14 }}
                    onClick={() => {
                      setLocation({ lat: r.lat, lng: r.lng, label: r.label });
                      onDone?.();
                    }}
                  >
                    {r.address}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <span className="small" style={{ textAlign: 'center' }}>or enter a ZIP code</span>
      <form
        className="row"
        style={{ gap: 8 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          try {
            setLocation(await placeForZip(zip));
            onDone?.();
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
          }
        }}
      >
        <input className="field" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="e.g. 90292" aria-label="ZIP code" value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))} style={{ flex: 1, fontSize: 17 }} />
        <button type="submit" className="btn primary" disabled={zip.length !== 5}>Use</button>
      </form>
      {!canSearchPlaces() && (
        <>
          <span className="small" style={{ textAlign: 'center' }}>or pick an area</span>
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {LA_AREAS.map((a) => (
              <button
                key={a.label}
                type="button"
                className="chip"
                onClick={() => {
                  setLocation(a);
                  onDone?.();
                }}
              >
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
    </div>
  );
}

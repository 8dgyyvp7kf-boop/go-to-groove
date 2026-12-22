import { useEffect, useState } from 'react';
import { useStore } from '../state/store';
import { VENUE_TYPES } from '../data/catalog';
import { canSearchPlaces, searchPlaces, type Found } from '../lib/location';
import type { Venue } from '../types';

/** Adds a venue. The address is looked up so the venue has an exact map position. */
export default function VenueForm({ onSaved, onCancel }: { onSaved: (v: Venue) => void; onCancel?: () => void }) {
  const store = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<string>(VENUE_TYPES[0]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Found[]>([]);
  const [picked, setPicked] = useState<Found | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const demo = store.mode === 'demo';

  useEffect(() => {
    if (picked || query.trim().length < 4 || !canSearchPlaces()) return setResults([]);
    const timer = setTimeout(() => {
      searchPlaces(query, { addresses: true, near: store.state.location ?? undefined })
        .then(setResults)
        .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, picked, store.state.location]);

  const save = async () => {
    setError('');
    if (!name.trim()) return setError('Add the venue name.');
    if (!picked && !demo) return setError('Search for the address and pick it from the list.');
    setBusy(true);
    try {
      const v = await store.addVenue({
        name: name.trim(),
        type,
        address: picked?.address ?? query.trim(),
        lat: picked?.lat ?? 0,
        lng: picked?.lng ?? 0,
      });
      onSaved(v);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack" style={{ gap: 12 }}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>Add a venue</span>
      <label className="lbl">Venue name<input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="lbl">
        Type of venue
        <select className="field" value={type} onChange={(e) => setType(e.target.value)}>
          {VENUE_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      {type === 'Private residence' && (
        <div className="info" role="note">
          The address is shown to everyone on your event page and map. Only list a home you're comfortable sharing publicly, or use a nearby meeting point.
        </div>
      )}
      <label className="lbl">
        Address
        <input
          className="field"
          value={picked ? picked.address : query}
          autoComplete="street-address"
          onChange={(e) => {
            setPicked(null);
            setQuery(e.target.value);
          }}
        />
      </label>
      {results.length > 0 && (
        <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 4 }} aria-label="Matching addresses">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng},${r.address}`}>
              <button type="button" className="btn quiet" style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', fontSize: 14, minHeight: 44 }} onClick={() => { setPicked(r); setResults([]); }}>
                {r.address}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!demo && !canSearchPlaces() && <span className="small">Address search needs the map key to be set up.</span>}
      {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</span>}
      <div className="row" style={{ gap: 8 }}>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button type="button" className="btn primary" style={{ flex: 1 }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save venue'}</button>
      </div>
    </div>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { VENUE_TYPES } from '../data/catalog';
import { canSearchPlaces, searchPlaces, type Found } from '../lib/location';
import { LA_CENTER } from '../data/losAngeles';
import type { Venue } from '../types';

/**
 * Adds a venue. The address is looked up so the venue has an exact map position.
 * A page with its own venue-type buttons passes them as typePicker (shown under the name) and the chosen type as venueType.
 */
export default function VenueForm(props: {
  onSaved: (v: Venue) => void;
  onCancel?: () => void;
  typePicker?: ReactNode;
  venueType?: string;
  /** Called with a suggested venue's type when one is picked, so the page can select it. */
  onSuggestedType?: (type: string) => void;
  /** A venue to change instead of adding a new one. */
  initial?: Venue;
}) {
  const { onSaved, onCancel, typePicker, onSuggestedType, initial } = props;
  const store = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [ownType, setType] = useState<string>(initial?.type ?? VENUE_TYPES[0]);
  const type = typePicker ? props.venueType : ownType;
  const [query, setQuery] = useState(initial?.address ?? '');
  const [results, setResults] = useState<Found[]>([]);
  const [picked, setPicked] = useState<Found | null>(
    initial ? { address: initial.address, label: initial.name, lat: initial.lat ?? 0, lng: initial.lng ?? 0 } : null,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Set when a typed address couldn't be found: the next Save keeps it as typed, pinned near the person's area.
  const [unplaced, setUnplaced] = useState('');
  const demo = store.mode === 'demo';
  // Venues already on the site with a similar name, so people pick the same place instead of retyping it.
  const [suggestions, setSuggestions] = useState<Venue[]>([]);
  const [usedSuggestion, setUsedSuggestion] = useState(Boolean(initial));

  useEffect(() => {
    if (usedSuggestion || name.trim().length < 2) return setSuggestions([]);
    let live = true;
    const timer = setTimeout(() => {
      store.findVenues(name).then((v) => live && setSuggestions(v)).catch(() => live && setSuggestions([]));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name, usedSuggestion, store]);

  const pickSuggestion = (v: Venue) => {
    setName(v.name);
    setPicked({ address: v.address, lat: v.lat ?? 0, lng: v.lng ?? 0 } as Found);
    setQuery(v.address);
    setType(v.type);
    onSuggestedType?.(v.type);
    setSuggestions([]);
    setUsedSuggestion(true);
  };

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
    if (!type) return setError('Pick the type of venue.');
    const typed = query.trim();
    if (!picked && !demo && typed.length < 5) return setError('Type the venue’s street address, then pick it from the list.');
    setBusy(true);
    try {
      let place: { address: string; lat: number; lng: number } | null = picked;
      if (!place && !demo) {
        // Nothing picked: look the typed address up once more and use the best match.
        const [best] = await searchPlaces(typed, { addresses: true, near: store.state.location ?? undefined }).catch(() => []);
        if (best) place = { address: typed, lat: best.lat, lng: best.lng };
        else if (unplaced === typed) {
          const near = store.state.location ?? LA_CENTER;
          place = { address: typed, lat: near.lat, lng: near.lng };
        } else {
          setUnplaced(typed);
          setError('We couldn’t find that address on the map. Check the spelling and add the city, or tap the save button again to keep it as typed (its map pin will go near your area until you fix it).');
          return;
        }
      }
      const details = {
        name: name.trim(),
        type,
        address: place?.address ?? typed,
        lat: place?.lat ?? 0,
        lng: place?.lng ?? 0,
      };
      const v = initial ? await store.updateVenue(initial.id, details) : await store.addVenue(details);
      onSaved(v);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack" style={{ gap: 12 }}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>{initial ? 'Edit venue' : 'Add a venue'}</span>
      {initial && <span className="small">Changes show on every event at this venue.</span>}
      <label className="lbl">
        Venue name
        <input
          className="field"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setUsedSuggestion(false);
          }}
        />
      </label>
      {suggestions.length > 0 && (
        <div className="stack" style={{ gap: 4 }}>
          <span className="small">Already on Go to Groove? Tap it to use the same name and address:</span>
          <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 4 }} aria-label="Venues already listed">
            {suggestions.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  className="btn quiet"
                  style={{ width: '100%', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', minHeight: 48, gap: 2 }}
                  onClick={() => pickSuggestion(v)}
                >
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{v.name}</span>
                  <span className="small">{v.address}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {typePicker ?? (
        <label className="lbl">
          Type of venue
          <select className="field" value={ownType} onChange={(e) => setType(e.target.value)}>
            {VENUE_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      )}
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
      {!demo && !picked && results.length === 0 && query.trim().length >= 4 && (
        <span className="small">No match yet? Keep typing, or add the city. You can also save the address as typed.</span>
      )}
      {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</span>}
      <div className="row" style={{ gap: 8 }}>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button type="button" className="btn primary" style={{ flex: 1 }} disabled={busy} onClick={save}>{busy ? 'Saving…' : initial ? 'Save venue changes' : 'Save venue'}</button>
      </div>
    </div>
  );
}

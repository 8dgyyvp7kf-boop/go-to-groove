import { lazy, Suspense, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { search, useStore } from '../state/store';
import { categoryInfo } from '../data/catalog';
import { formatShort, formatTime } from '../lib/dates';
import { BottomNav } from '../components/ui';
import { Chevron, ListIcon, Search, Sliders } from '../components/Icons';
import { LA_CENTER } from '../data/losAngeles';

const RealMap = lazy(() => import('../components/RealMap'));

/**
 * Events on a map. With real listings and a map key it's a street map.
 * With sample listings it's a schematic: pins sit at each venue's offset from the person, scaled to the distance limit.
 */
export default function MapView() {
  const store = useStore();
  const f = store.state.filters;
  const results = search(store);
  const [picked, setPicked] = useState(0);
  // One pin per venue: the nearest-soonest event there.
  const pins = results.filter((o, i) => results.findIndex((x) => x.venue.id === o.venue.id) === i);
  const sel = pins[Math.min(picked, pins.length - 1)];
  // A name search shows every upcoming date of what matched; the map zooms to fit them.
  const searching = f.query.trim() !== '';
  const hereCount = sel ? results.filter((o) => o.venue.id === sel.venue.id).length : 0;
  if (store.mode === 'live' && !store.state.location) return <Navigate to="/" replace />;
  const center = store.state.location ?? LA_CENTER;
  const real = store.mode === 'demo' || Boolean(store.state.location);
  const radius = 42; // % of the map's shorter side for the distance ring
  const pos = (dx: number, dy: number) => ({ left: `${50 + (dx / f.maxMiles) * radius}%`, top: `${50 - (dy / f.maxMiles) * radius}%` });

  return (
    <div className="screen">
      <h1 className="sr">Events on a map</h1>
      <div className="map">
        {real ? (
          <Suspense fallback={null}>
            <RealMap center={center} maxMiles={f.maxMiles} fitPins={searching} pins={pins} selected={Math.min(picked, pins.length - 1)} onPick={setPicked} />
          </Suspense>
        ) : (
        <>
        <svg className="streets" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100">
          <rect x="62" y="14" width="40" height="18" rx="3" fill="#D6E8D0" />
          <path d="M-5 76 L105 68 L105 77 L-5 85z" fill="#CFE0EE" />
          {[24, 52, 64].map((y) => <rect key={y} x="0" y={y} width="100" height={y === 52 ? 2 : 1.2} fill="#fff" />)}
          {[24, 50, 76].map((x) => <rect key={x} x={x} y="0" width={x === 24 ? 3 : 1.6} height="100" fill="#fff" />)}
        </svg>
        <div className="plot">
        <div
          aria-hidden="true"
          style={{ position: 'absolute', left: `${50 - radius}%`, top: `${50 - radius}%`, width: `${radius * 2}%`, height: `${radius * 2}%`, borderRadius: '50%', border: '2px dashed #8a877f', background: 'rgba(22,22,26,0.04)' }}
        />
        {pins.map((o, i) => {
          const on = o === sel;
          const size = on ? 40 : 30;
          return (
            <button
              key={o.key}
              type="button"
              className={`pin${on ? ' on' : ''}`}
              style={pos(o.venue.dx, o.venue.dy)}
              aria-label={`${i + 1}. ${o.series.title}, ${o.miles.toFixed(1)} miles`}
              aria-pressed={on}
              onClick={() => setPicked(i)}
            >
              <span style={{ width: size, height: size, background: categoryInfo(o.series.category).color }}>{i + 1}</span>
            </button>
          );
        })}
        <div className="me" role="img" aria-label="You are here" style={{ left: '50%', top: '50%' }} />
        </div>
        </>
        )}
        <div className="map-top">
          <label className="search" style={{ flex: 1, minWidth: 0 }}>
            <Search size={18} />
            <span className="sr">Search</span>
            <input type="search" style={{ minWidth: 0 }} placeholder="Search this area" value={f.query} onChange={(e) => store.update((s) => ({ ...s, filters: { ...s.filters, query: e.target.value } }))} />
          </label>
          <Link to="/" className="btn primary" style={{ minHeight: 48 }}>
            <ListIcon size={18} />
            List
          </Link>
          <Link to="/filters" className="icon-btn" aria-label="Filters" style={{ width: 48, height: 48, flex: 'none' }}>
            <Sliders size={20} />
          </Link>
        </div>
      </div>
      <div className="sheet">
        <div className="grabber" aria-hidden="true" />
        <div className="between">
          <span style={{ fontFamily: 'var(--display)', fontSize: 17, fontWeight: 600 }}>
            {results.length} {results.length === 1 ? 'event' : 'events'}
            {searching ? ` · ${pins.length} ${pins.length === 1 ? 'place' : 'places'}, all dates` : ` within ${f.maxMiles} mi`}
          </span>
          <span className="small">Tap a pin</span>
        </div>
        {sel ? (
          <Link to={`/event/${sel.key}`} className="card row" style={{ textDecoration: 'none', padding: 12, gap: 14 }}>
            <span className="avatar" style={{ width: 44, height: 44, background: categoryInfo(sel.series.category).color, border: 0 }}>
              {pins.indexOf(sel) + 1}
            </span>
            <span className="stack" style={{ gap: 3, flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
                {formatShort(sel.date)} · {formatTime(sel.series.startTime)} · {categoryInfo(sel.series.category).single}
              </span>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{sel.series.title}</span>
              <span className="muted">
                {sel.venue.name} · {sel.miles.toFixed(1)} mi away
              </span>
            </span>
            <Chevron size={20} />
          </Link>
        ) : null}
        {sel && hereCount > 1 && (
          <Link to="/" className="small" style={{ fontWeight: 600 }}>
            {hereCount} events at {sel.venue.name}. See them all in the list
          </Link>
        )}
        {sel ? null : (
          <p className="muted" style={{ margin: 0 }}>No events here. Try more days or a wider distance.</p>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

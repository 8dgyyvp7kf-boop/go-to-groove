import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import { CATEGORIES, FITNESS_CATEGORIES, GENRES } from '../data/catalog';
import { Check } from '../components/Icons';
import PostEventCard from '../components/PostEventCard';

export default function Onboarding() {
  const { state, update } = useStore();
  const navigate = useNavigate();
  const n = state.myGenres.length + state.myTypes.length;
  const fitnessTypes = CATEGORIES.filter((c) => FITNESS_CATEGORIES.includes(c.id));
  const otherTypes = CATEGORIES.filter((c) => c.id !== 'concert' && !FITNESS_CATEGORIES.includes(c.id));
  const typeTile = (c: (typeof CATEGORIES)[number]) => {
    const on = state.myTypes.includes(c.id);
    return (
      <Tile key={c.id} label={c.plural} on={on} onClick={() => update((s) => ({ ...s, myTypes: on ? s.myTypes.filter((x) => x !== c.id) : [...s.myTypes, c.id] }))} />
    );
  };
  const grid = { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 } as const;

  const finish = () => {
    update((s) => ({ ...s, onboarded: true }));
    navigate('/');
  };

  return (
    <div className="screen">
      <main className="scroll">
        <div className="between" style={{ alignItems: 'center' }}>
          <div className="progress" style={{ width: 84 }} role="img" aria-label="Step 2 of 3">
            <span className="on" />
            <span className="on" />
            <span />
          </div>
          <Link to="/" onClick={() => update((s) => ({ ...s, onboarded: true }))} className="link-btn" style={{ display: 'flex', alignItems: 'center', color: 'var(--muted)' }}>
            Skip
          </Link>
        </div>
        <PostEventCard />
        <div className="stack" style={{ gap: 6 }}>
          <h1>What moves you?</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
            Pick any music and events you like. We'll point these out first, and you can change them any time.
          </p>
        </div>
        <span className="overline">Music</span>
        <div style={grid}>
          {GENRES.map((g) => {
            const on = state.myGenres.includes(g);
            return (
              <Tile
                key={g}
                label={g}
                on={on}
                onClick={() => update((s) => ({ ...s, myGenres: on ? s.myGenres.filter((x) => x !== g) : [...s.myGenres, g] }))}
              />
            );
          })}
        </div>
        <span className="overline">Fitness &amp; wellness</span>
        <div style={grid}>{fitnessTypes.map(typeTile)}</div>
        <span className="overline">More events</span>
        <div style={grid}>{otherTypes.map(typeTile)}</div>
      </main>
      <div className="footer">
        <button type="button" className="btn primary big" onClick={finish}>
          {n === 0 ? 'Continue' : `Continue with ${n} ${n === 1 ? 'pick' : 'picks'}`}
        </button>
      </div>
    </div>
  );
}

function Tile({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`chip${on ? ' on' : ''}`}
      style={{ height: 64, borderRadius: 14, position: 'relative', fontWeight: 600, padding: '0 8px' }}
      onClick={onClick}
    >
      {label}
      {on && (
        <span style={{ position: 'absolute', top: 5, right: 5, background: 'var(--accent)', color: 'var(--on-accent)', borderRadius: '50%', display: 'flex' }}>
          <Check size={14} />
        </span>
      )}
    </button>
  );
}

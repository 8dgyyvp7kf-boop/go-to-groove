import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import { CATEGORIES, GENRES } from '../data/catalog';
import { MultiChips } from '../components/ui';
import { Check } from '../components/Icons';
import type { Category } from '../types';

export default function Onboarding() {
  const { state, update } = useStore();
  const navigate = useNavigate();
  const n = state.myGenres.length;
  const otherTypes = CATEGORIES.filter((c) => c.id !== 'concert');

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
        <div className="stack" style={{ gap: 6 }}>
          <h1>What music moves you?</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
            Pick as many as you like. We'll point these out first, and you can change them any time.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {GENRES.map((g) => {
            const on = state.myGenres.includes(g);
            return (
              <button
                key={g}
                type="button"
                aria-pressed={on}
                className={`chip${on ? ' on' : ''}`}
                style={{ height: 64, borderRadius: 14, position: 'relative', fontWeight: 600, padding: '0 8px' }}
                onClick={() => update((s) => ({ ...s, myGenres: on ? s.myGenres.filter((x) => x !== g) : [...s.myGenres, g] }))}
              >
                {g}
                {on && (
                  <span style={{ position: 'absolute', top: 5, right: 5, background: '#fff', color: 'var(--ink)', borderRadius: '50%', display: 'flex' }}>
                    <Check size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <section className="stack">
          <h2>Also show me</h2>
          <MultiChips<Category>
            options={otherTypes.map((c) => c.id)}
            value={state.myTypes}
            onChange={(v) => update((s) => ({ ...s, myTypes: v }))}
            labels={(id) => CATEGORIES.find((c) => c.id === id)!.plural}
          />
        </section>
      </main>
      <div className="footer">
        <button type="button" className="btn primary big" onClick={finish}>
          {n === 0 ? 'Continue' : `Continue with ${n} ${n === 1 ? 'genre' : 'genres'}`}
        </button>
      </div>
    </div>
  );
}

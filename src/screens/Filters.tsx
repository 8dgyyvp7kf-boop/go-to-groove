import { useNavigate } from 'react-router-dom';
import { search, useStore, type Filters as F } from '../state/store';
import { CATEGORIES, FITNESS_CATEGORIES, GENRES, VENUE_TYPES } from '../data/catalog';
import { addDays, formatShort, nextDays, today, weekday, type TimeOfDay } from '../lib/dates';
import { BottomNav, Chip, MultiChips, useGoBack } from '../components/ui';
import { Close } from '../components/Icons';
import FromPicker from '../components/FromPicker';
import type { Category } from '../types';

const TIMES: TimeOfDay[] = ['Morning', 'Afternoon', 'Evening', 'Late night'];

export default function Filters() {
  const store = useStore();
  const { state, update } = store;
  const f = state.filters;
  const navigate = useNavigate();
  const goBack = useGoBack();
  const set = (patch: Partial<F>) => update((s) => ({ ...s, filters: { ...s.filters, ...patch } }));
  const t = today();

  // Friday to Sunday of this week, from today on.
  const weekend = nextDays(t, 7 - weekday(t)).filter((d) => weekday(d) >= 4);
  const quick: [string, string[]][] = [
    ['Today', [t]],
    ['Tomorrow', [addDays(t, 1)]],
    ['This weekend', weekend],
    ['Next 7 days', nextDays(t, 7)],
  ];
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  const days = [...f.days].sort();
  const from = days[0] ?? t;
  const to = days[days.length - 1] ?? addDays(t, 6);
  const setRange = (a: string, b: string) => {
    if (!a || !b) return;
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    const n = Math.min(60, Math.round((Date.parse(hi) - Date.parse(lo)) / 86_400_000) + 1);
    set({ days: nextDays(lo, n) });
  };
  const count = search(store).length;

  return (
    <div className="screen">
      <div className="between" style={{ height: 64, padding: '0 12px', alignItems: 'center', borderBottom: '1px solid var(--line)', flex: 'none' }}>
        <button type="button" className="icon-btn" aria-label="Close filters" onClick={goBack}>
          <Close />
        </button>
        <h1 style={{ fontSize: 20 }}>Filters</h1>
        <button type="button" className="link-btn" onClick={() => set({ days: [t, addDays(t, 1)], maxMiles: 10, categories: [], genres: [], venueTypes: [], times: [], freeOnly: false })}>
          Clear all
        </button>
      </div>
      <main className="scroll" style={{ gap: 28, paddingTop: 20 }}>
        <section className="stack" style={{ gap: 12 }}>
          <h2>When</h2>
          <div className="chips">
            {quick.map(([label, ds]) => (
              <Chip key={label} on={same(days, ds)} onClick={() => set({ days: ds })}>
                {label}
              </Chip>
            ))}
          </div>
          <div className="grid2" style={{ gap: 10 }}>
            <label className="lbl">
              From
              <input className="field" type="date" value={from} min={t} onChange={(e) => setRange(e.target.value, to)} />
            </label>
            <label className="lbl">
              To
              <input className="field" type="date" value={to} min={t} onChange={(e) => setRange(from, e.target.value)} />
            </label>
          </div>
          <span className="small">
            {days.length ? `${days.length} ${days.length === 1 ? 'day' : 'days'}: ${formatShort(from)}${days.length > 1 ? ` to ${formatShort(to)}` : ''}` : 'Any day this week'}
          </span>
          <MultiChips<TimeOfDay> options={TIMES} value={f.times} onChange={(v) => set({ times: v })} />
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <div className="between" style={{ alignItems: 'center' }}>
            <h2>
              <label htmlFor="dist">Distance</label>
            </h2>
            <span className="distance-value">Within {f.maxMiles} mi</span>
          </div>
          <input
            id="dist"
            className="distance-slider"
            type="range"
            min={1}
            max={50}
            step={1}
            value={f.maxMiles}
            style={{ ['--pct' as string]: `${((f.maxMiles - 1) / 49) * 100}%` }}
            onChange={(e) => set({ maxMiles: Number(e.target.value) })}
          />
          <div className="between" style={{ fontSize: 14, fontWeight: 600, color: 'var(--muted)' }}>
            <span>1 mi</span>
            <span>50 mi</span>
          </div>
          <span className="label">From</span>
          <FromPicker />
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <div className="between">
            <h2>Music genres</h2>
            <span className="muted">{f.genres.length ? `${f.genres.length} selected` : 'Any genre'}</span>
          </div>
          <MultiChips options={GENRES} value={f.genres} onChange={(v) => set({ genres: v })} />
          {state.myGenres.length > 0 && (
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => set({ genres: state.myGenres })}>
              Use my genres ({state.myGenres.length})
            </button>
          )}
        </section>
        <section className="stack" style={{ gap: 12 }}>
          <h2>Fitness &amp; wellness</h2>
          <MultiChips<Category>
            options={FITNESS_CATEGORIES}
            value={f.categories.filter((c) => FITNESS_CATEGORIES.includes(c))}
            onChange={(v) => set({ categories: [...f.categories.filter((c) => !FITNESS_CATEGORIES.includes(c)), ...v] })}
            labels={(id) => CATEGORIES.find((c) => c.id === id)!.plural}
          />
        </section>
        <section className="stack" style={{ gap: 12 }}>
          <h2>Event types</h2>
          <div className="chips">
            <Chip on={!!f.freeOnly} onClick={() => set({ freeOnly: !f.freeOnly })}>Free!</Chip>
          </div>
          <MultiChips<Category>
            options={CATEGORIES.map((c) => c.id).filter((c) => !FITNESS_CATEGORIES.includes(c))}
            value={f.categories.filter((c) => !FITNESS_CATEGORIES.includes(c))}
            onChange={(v) => set({ categories: [...f.categories.filter((c) => FITNESS_CATEGORIES.includes(c)), ...v] })}
            labels={(id) => CATEGORIES.find((c) => c.id === id)!.plural}
          />
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <div className="between">
            <h2>Venue types</h2>
            <span className="muted">{f.venueTypes.length ? `${f.venueTypes.length} selected` : 'Any venue'}</span>
          </div>
          <MultiChips options={VENUE_TYPES} value={f.venueTypes} onChange={(v) => set({ venueTypes: v })} />
        </section>
      </main>
      <div className="footer">
        <button type="button" className="btn primary big" onClick={() => navigate('/')}>
          Show {count} {count === 1 ? 'event' : 'events'}
        </button>
      </div>
      <BottomNav />
    </div>
  );
}

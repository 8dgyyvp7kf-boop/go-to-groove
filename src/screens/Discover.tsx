import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { LOAD_MILES, search, useStore } from '../state/store';
import { CATEGORIES, DISCOVER_CHIPS, categoryInfo } from '../data/catalog';
import { addDays, monthYear, nextDays, parseDate, today, WEEKDAY_SHORT, weekday } from '../lib/dates';
import { Chip, Empty, EventCard, Screen } from '../components/ui';
import { MapIcon, Person, Pin, Plus, Sliders } from '../components/Icons';
import LocationPicker from '../components/LocationPicker';
import PostEventCard, { usePostEventPath } from '../components/PostEventCard';
import SearchBar from '../components/SearchBar';

export default function Discover() {
  const store = useStore();
  const { state, update } = store;
  const f = state.filters;
  /** Organizers go straight to a new listing; everyone else signs up as an organizer first. */
  // Organizers go straight to the New event form; everyone else signs up first.
  const postEventPath = usePostEventPath();
  const results = search(store);
  // Typing a name searches every upcoming date, not just the days picked below.
  const searching = f.query.trim() !== '';
  // The day row starts at the first day picked (when that's later than today), so picked days are always in view.
  const firstPicked = [...f.days].sort()[0];
  const weekStart = firstPicked && firstPicked > today() ? firstPicked : today();
  const week = nextDays(weekStart, 7);
  const extraFilters = f.genres.length + f.venueTypes.length + f.times.length + (f.categories.length > 1 ? 1 : 0);

  const setFilters = (patch: Partial<typeof f>) => update((s) => ({ ...s, filters: { ...s.filters, ...patch } }));
  const toggleDay = (d: string) => setFilters({ days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort() });
  const single = f.categories.length === 1 ? f.categories[0] : null;
  const live = store.mode === 'live';

  if (live && !state.location) {
    return (
      <Screen>
        <h1>Discover</h1>
        <PostEventCard />
        <LocationPicker />
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="between" style={{ alignItems: 'center' }}>
        <Logo />
        <div className="row" style={{ gap: 8 }}>
          {store.mode === 'live' && !store.account ? (
            <Link to="/signin?next=/" className="btn quiet" style={{ textDecoration: 'none' }}>
              Sign in
            </Link>
          ) : (
            <Link to="/account" className="icon-btn" aria-label="Account and settings">
              <Person size={20} />
            </Link>
          )}
          <Link to="/filters" className="icon-btn dark" aria-label={extraFilters ? `Filters, ${extraFilters} on` : 'Filters'}>
            <Sliders size={20} />
          </Link>
        </div>
      </div>
      <Link to="/location" className="row" style={{ gap: 8, textDecoration: 'none' }} aria-label="Change location">
        <Pin size={20} />
        <div className="stack" style={{ gap: 0 }}>
          <span className="small">Near you</span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>{live ? (state.location?.label ?? 'Set your location') : (state.location?.label ?? 'Downtown Los Angeles')}</span>
        </div>
      </Link>
      <div className="between" style={{ marginTop: -6, alignItems: 'center' }}>
        <h1>Discover</h1>
        <Link to={postEventPath} className="btn primary" style={{ textDecoration: 'none', gap: 6 }}>
          <Plus size={18} /> Post an event
        </Link>
      </div>
      <SearchBar
        value={f.query}
        placeholder="Search events, venues, artists, promoters"
        onChange={(query) => setFilters({ query })}
        onSubmit={() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />
      <div className="stack" style={{ gap: 8 }}>
        <div className="between">
          <span className="label">{monthYear(week[0])}</span>
          {!searching && weekStart !== today() ? (
            <button type="button" className="link-btn" style={{ fontSize: 13 }} onClick={() => setFilters({ days: [today(), addDays(today(), 1)] })}>
              Back to this week
            </button>
          ) : (
            <span className="small">{searching ? 'Searching all dates' : 'Tap days to add or remove'}</span>
          )}
        </div>
        <div className="days" style={searching ? { opacity: 0.45 } : undefined}>
          {week.map((d) => {
            const on = f.days.includes(d);
            return (
              <button key={d} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => toggleDay(d)}>
                <span className="d">{WEEKDAY_SHORT[weekday(d)]}</span>
                <span className="n">{parseDate(d).getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="chips scroll-x">
        <Chip on={f.categories.length === 0} onClick={() => setFilters({ categories: [] })}>All</Chip>
        <Chip on={!!f.freeOnly} onClick={() => setFilters({ freeOnly: !f.freeOnly })}>Free!</Chip>
        {DISCOVER_CHIPS.map((c) => (
          <Chip key={c} on={single === c} onClick={() => setFilters({ categories: [c] })}>
            {categoryInfo(c).plural}
          </Chip>
        ))}
      </div>
      <div id="results" className="between" style={{ alignItems: 'center', marginBottom: -6, scrollMarginTop: 12 }}>
        <span className="muted" style={{ color: 'var(--muted)' }} aria-live="polite">
          <strong style={{ color: 'var(--ink)' }}>{results.length} {results.length === 1 ? 'event' : 'events'}</strong>{searching ? ' · all dates' : ''}
        </span>
        <div className="row" role="radiogroup" aria-label="Sort events" style={{ gap: 4 }}>
          {([['soonest', 'Soonest'], ['nearest', 'Nearest']] as const).map(([id, label]) => {
            const on = (f.sort ?? 'soonest') === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setFilters({ sort: id })}
                style={{
                  minHeight: 32, padding: '0 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  border: `1px solid ${on ? 'var(--accent)' : 'var(--line)'}`,
                  background: on ? 'var(--accent)' : 'var(--card)',
                  color: on ? 'var(--on-accent)' : 'var(--ink)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="between" style={{ alignItems: 'center', marginTop: -4 }}>
        <span className="small">{(f.sort ?? 'soonest') === 'nearest' ? 'Closest to you first' : 'Happening soonest first'}</span>
        <Link to="/filters" style={{ fontSize: 13, fontWeight: 600 }}>
          {searching ? `Up to ${LOAD_MILES} mi` : `Within ${f.maxMiles} mi`}{extraFilters ? ` · ${extraFilters} more` : ''}
        </Link>
      </div>
      {results.length > 0 && (
        <Link to="/map" className="btn quiet" style={{ fontSize: 14, minHeight: 44 }}>
          <MapIcon size={18} /> See {results.length === 1 ? 'it' : `all ${results.length}`} on the map
        </Link>
      )}
      <div className="stack">
        {results.map((o) => (
          <EventCard
            key={o.key}
            o={o}
            extra={
              state.myGenres.some((g) => o.series.genres.includes(g)) ? <span className="note">Matches your genres</span> : null
            }
          />
        ))}
        {results.length === 0 && store.loading && <Empty>Finding events near you…</Empty>}
        {results.length === 0 && !store.loading && (
          <Empty>
            {searching ? (
              <>Nothing in the next 3 months matches "{f.query.trim()}". Check the spelling, try part of the name, or clear some <Link to="/filters">filters</Link>.</>
            ) : (
              <>No events match. {f.days.length === 0 ? '' : 'Add more days, '}widen your distance or clear some <Link to="/filters">filters</Link>.</>
            )}
          </Empty>
        )}
      </div>
      {f.categories.length > 1 && (
        <p className="small">Showing {f.categories.map((c) => CATEGORIES.find((x) => x.id === c)!.plural).join(', ')}.</p>
      )}
      <Link to={postEventPath} className="btn primary big" style={{ textDecoration: 'none', gap: 8 }}>
        <Plus size={20} /> Host events? Post an event for free
      </Link>
    </Screen>
  );
}

import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import type { Friend, Occurrence } from '../types';
import { categoryInfo } from '../data/catalog';
import { formatShort, formatTime } from '../lib/dates';
import { Bookmark, Compass, MapIcon, People } from './Icons';
import { useStore } from '../state/store';
import EventImage from './EventImage';

export function Chip(props: { on: boolean; onClick: () => void; children: ReactNode; label?: string; role?: 'radio'; disabled?: boolean }) {
  const { on, onClick, children, label, role, disabled } = props;
  return (
    <button
      type="button"
      className={`chip${on ? ' on' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      {...(role ? { role, 'aria-checked': on } : { 'aria-pressed': on })}
    >
      {children}
    </button>
  );
}

/** A row of chips where any number can be on. */
export function MultiChips<T extends string>(props: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void; labels?: (o: T) => string; max?: number }) {
  const { options, value, onChange, labels, max } = props;
  return (
    <div className="chips">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <Chip
            key={o}
            on={on}
            onClick={() => {
              if (on) onChange(value.filter((x) => x !== o));
              else if (max === undefined || value.length < max) onChange([...value, o]);
            }}
          >
            {labels ? labels(o) : o}
          </Chip>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>(props: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={props.label}>
      {props.options.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={props.value === id} className={props.value === id ? 'on' : ''} onClick={() => props.onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Tag({ occurrence }: { occurrence: Occurrence }) {
  const c = categoryInfo(occurrence.series.category);
  const genre = occurrence.series.genres[0];
  return (
    <span className="tag" style={{ color: c.color, background: c.bg }}>
      {c.single}
      {genre ? ` · ${genre}` : ''}
    </span>
  );
}

export function EventCard({ o, extra }: { o: Occurrence; extra?: ReactNode }) {
  return (
    <Link to={`/event/${o.key}`} className="card event-card">
      <div className="when">
        <span className="day">
          {formatShort(o.date).split(', ')[0]}
          <br />
          {formatShort(o.date).split(', ')[1]}
        </span>
        <span className="time">{formatTime(o.series.startTime)}</span>
      </div>
      <div className="body">
        <Tag occurrence={o} />
        <span className="title">{o.series.title}</span>
        <span className="sub">
          {o.venue.name} · {o.miles.toFixed(1)} mi
        </span>
        {extra}
      </div>
      <EventImage series={o.series} compact className="event-thumb" />
    </Link>
  );
}

export function Avatar({ f, size = 40 }: { f: Pick<Friend, 'initials' | 'color' | 'avatarUrl'>; size?: number }) {
  if (f.avatarUrl)
    return <img className="avatar" src={f.avatarUrl} alt="" aria-hidden="true" style={{ width: size, height: size, objectFit: 'cover', background: f.color }} />;
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: f.color, fontSize: size * 0.36 }}>
      {f.initials}
    </span>
  );
}

/**
 * Back: the previous screen in the app, or Discover when there isn't one
 * (a link opened from a message, a new tab, or the page reloaded).
 */
export function useGoBack(fallback = '/') {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}

export function BottomNav() {
  // A dot on Friends while a friend's invite hasn't been looked at.
  const newInvites = useStore().invites.filter((i) => !i.seen).length;
  const item = (to: string, label: string, icon: ReactNode, dot = 0) => (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
      <span style={{ position: 'relative', display: 'inline-flex' }}>
        {icon}
        {dot > 0 && <span className="nav-dot" aria-label={`${dot} new invitation${dot === 1 ? '' : 's'}`} />}
      </span>
      {label}
    </NavLink>
  );
  return (
    <nav className="bottom-nav" aria-label="Main">
      {item('/', 'Discover', <Compass />)}
      {item('/map', 'Map', <MapIcon />)}
      {item('/saved', 'Saved', <Bookmark />)}
      {item('/friends', 'Friends', <People />, newInvites)}
    </nav>
  );
}

export function Screen({ children, nav = true, footer }: { children: ReactNode; nav?: boolean; footer?: ReactNode }) {
  return (
    <div className="screen">
      <main className="scroll">{children}</main>
      {footer && <div className="footer">{footer}</div>}
      {nav && <BottomNav />}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

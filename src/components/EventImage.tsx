// An event's picture: its own photo when it has one, otherwise a cover drawn in its event type's colours,
// so every listing has an image.
import type { CSSProperties } from 'react';
import { categoryInfo } from '../data/catalog';
import type { EventSeries } from '../types';

/** Picks one of a few cover patterns from the listing's id, so neighbouring covers don't all look alike. */
const pattern = (id: string) => [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3;

export default function EventImage({ series, compact = false, className, style }: { series: EventSeries; compact?: boolean; className?: string; style?: CSSProperties }) {
  if (series.imageUrl) {
    return <img className={className} src={series.imageUrl} alt="" loading="lazy" style={{ objectFit: 'cover', display: 'block', ...style }} />;
  }
  const c = categoryInfo(series.category);
  const p = pattern(series.id);
  const genre = series.genres[0];
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        padding: compact ? 8 : 18,
        background: `linear-gradient(135deg, ${c.color} 0%, ${c.color}cc 45%, #1b1b22 140%)`,
        color: '#fff',
        ...style,
      }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.22 }}>
        {p === 0 && (
          <>
            <circle cx="82" cy="18" r="34" fill="none" stroke="#fff" strokeWidth="3" />
            <circle cx="82" cy="18" r="20" fill="none" stroke="#fff" strokeWidth="3" />
            <circle cx="82" cy="18" r="6" fill="#fff" />
          </>
        )}
        {p === 1 && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={50 + i * 9} y={60 - ((i * 37) % 45)} width="5" height={40 + ((i * 37) % 45)} rx="2.5" fill="#fff" />
            ))}
          </>
        )}
        {p === 2 && (
          <>
            <path d="M0 70 Q25 50 50 70 T100 70" fill="none" stroke="#fff" strokeWidth="3" />
            <path d="M0 82 Q25 62 50 82 T100 82" fill="none" stroke="#fff" strokeWidth="3" />
            <circle cx="78" cy="24" r="14" fill="#fff" />
          </>
        )}
      </svg>
      {!compact && (
        <span style={{ position: 'relative', fontFamily: 'var(--display)', fontWeight: 700, fontSize: 26, lineHeight: 1.1, textShadow: '0 1px 8px rgba(0,0,0,0.25)' }}>
          {c.single}
          {genre && <span style={{ display: 'block', fontSize: 16, fontWeight: 600, opacity: 0.9 }}>{genre}</span>}
        </span>
      )}
      {compact && (
        <span style={{ position: 'relative', fontSize: 10, fontWeight: 700, lineHeight: 1.15, letterSpacing: '0.02em', textTransform: 'uppercase' }}>{c.single}</span>
      )}
    </span>
  );
}

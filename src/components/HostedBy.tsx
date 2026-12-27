import { useEffect, useState } from 'react';
import { isLive } from '../lib/config';
import { organizerCard, initialsOf } from '../data/remote';
import { LA_ORGANIZERS } from '../data/losAngeles';
import { Verified } from './Icons';
import type { Organizer } from '../types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
type Card = Organizer & { claimed: boolean };
const cache = new Map<string, Card | null>();

/** Venue, artist or event promoter, as in "Added by the venue". Studios and galleries host at their own place. */
export function roleLabel(role: string): 'venue' | 'artist' | 'event promoter' {
  const r = role.toLowerCase();
  if (r.startsWith('artist')) return 'artist';
  if (r.startsWith('venue') || r.startsWith('fitness') || r.startsWith('gallery')) return 'venue';
  return 'event promoter';
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Forgets a cached organizer card (after someone claims it). */
export function forgetOrganizerCard(organizerId: string) {
  cache.delete(organizerId);
}

/** An organizer's public card: name, role, logo, Verified, and whether anyone has claimed it yet. */
export function useOrganizerCard(organizerId: string): Card | null {
  const [org, setOrg] = useState<Card | null>(() => cache.get(organizerId) ?? null);

  useEffect(() => {
    if (cache.has(organizerId)) return setOrg(cache.get(organizerId)!);
    if (!isLive) {
      const o = LA_ORGANIZERS.find((x) => x.id === organizerId);
      const found = o ? { id: o.id, name: o.name, role: o.role, website: o.website, verified: false, claimed: false } : null;
      cache.set(organizerId, found);
      return setOrg(found);
    }
    if (!UUID.test(organizerId)) return setOrg(null);
    let gone = false;
    organizerCard(organizerId)
      .then((o) => {
        cache.set(organizerId, o);
        if (!gone) setOrg(o);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [organizerId]);
  return org;
}

/** Who added the event: the organizer's logo (or initials), name, whether they're a venue, artist or event promoter, and their Verified badge. */
export default function HostedBy({ organizerId }: { organizerId: string }) {
  const org = useOrganizerCard(organizerId);
  if (!org) return null;
  return (
    <div className="row" style={{ gap: 10, alignItems: 'center' }}>
      {org.logoUrl ? (
        <img src={org.logoUrl} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--line)', flex: 'none' }} />
      ) : (
        <span className="avatar" aria-hidden="true" style={{ width: 36, height: 36, background: 'var(--accent)', fontSize: 13, border: 0 }}>{initialsOf(org.name)}</span>
      )}
      <span className="stack" style={{ gap: 0 }}>
        <span className="small">{org.claimed ? `Added by the ${roleLabel(org.role)}` : `${capital(roleLabel(org.role))} · listed by Go to Groove`}</span>
        <span className="row" style={{ gap: 4, fontWeight: 600, fontSize: 15 }}>
          {org.name}
          {org.verified && <span title="Verified" style={{ display: 'inline-flex' }}><Verified size={16} /></span>}
        </span>
      </span>
    </div>
  );
}

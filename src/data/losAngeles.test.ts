import { describe, expect, it } from 'vitest';
import { LA_EVENTS, LA_ORGANIZERS, LA_VENUES } from './losAngeles';
import { sampleFriends } from './sample';
import { GENRES, MAX_ORGANIZER_GENRES } from './catalog';
import { datesBetween } from '../lib/recurrence';
import { weekday } from '../lib/dates';

describe('Los Angeles listings', () => {
  const venues = new Set(LA_VENUES.map((v) => v.id));
  const orgs = new Set(LA_ORGANIZERS.map((o) => o.id));

  it('point at venues and organizers that exist', () => {
    for (const e of LA_EVENTS) {
      expect(venues.has(e.venueId), e.id).toBe(true);
      expect(orgs.has(e.organizerId), e.id).toBe(true);
    }
    for (const v of LA_VENUES) if (v.organizerId) expect(orgs.has(v.organizerId), v.id).toBe(true);
  });

  it('use known genres, times and real links', () => {
    for (const e of LA_EVENTS) {
      expect(e.genres.length).toBeLessThanOrEqual(MAX_ORGANIZER_GENRES);
      for (const g of e.genres) expect(GENRES, e.id).toContain(g);
      expect(e.startTime).toMatch(/^\d\d:\d\d$/);
      expect(e.ticketUrl).toMatch(/^https:\/\//);
    }
  });

  it('have unique ids and sit in the Los Angeles area', () => {
    expect(new Set(LA_EVENTS.map((e) => e.id)).size).toBe(LA_EVENTS.length);
    for (const v of LA_VENUES) {
      expect(v.lat).toBeGreaterThan(33.7);
      expect(v.lat).toBeLessThan(34.4);
      expect(v.lng).toBeGreaterThan(-118.7);
      expect(v.lng).toBeLessThan(-117.9);
    }
  });

  it('put weekly series on the right days', () => {
    // Wednesday and Friday yoga, Sunday markets (0 = Monday).
    const yoga = LA_EVENTS.find((e) => e.id === 'la-grand-park-wellness')!;
    const dates = datesBetween(yoga, '2026-12-21', '2027-01-10');
    expect(dates).not.toContain('2027-01-01');
    expect(dates.map(weekday).every((d) => d === 2 || d === 4)).toBe(true);
    expect(dates[0]).toBe('2027-01-06');
    const market = LA_EVENTS.find((e) => e.id === 'la-smorgasburg')!;
    expect(datesBetween(market, '2026-12-21', '2027-01-04')).toEqual(['2026-12-27', '2027-01-03']);
  });

  it("give sample friends plans on real dates", () => {
    const byId = new Map(LA_EVENTS.map((e) => [e.id, e]));
    for (const f of sampleFriends()) {
      for (const key of Object.keys(f.plans)) {
        const [id, date] = key.split('@');
        const e = byId.get(id);
        expect(e, key).toBeDefined();
        expect(datesBetween(e!, date, date), key).toEqual([date]);
      }
    }
  });
});

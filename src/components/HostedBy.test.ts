import { describe, expect, it } from 'vitest';
import { roleLabel } from './HostedBy';

describe('roleLabel', () => {
  it('sorts every organizer into venue, artist or event promoter', () => {
    expect(roleLabel('artist')).toBe('artist');
    expect(roleLabel('Venue')).toBe('venue');
    expect(roleLabel('fitness')).toBe('venue');
    expect(roleLabel('gallery')).toBe('venue');
    expect(roleLabel('promoter')).toBe('event promoter');
    expect(roleLabel('community')).toBe('event promoter');
    expect(roleLabel('Team')).toBe('event promoter');
  });
});

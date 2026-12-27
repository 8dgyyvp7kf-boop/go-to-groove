import { describe, expect, it } from 'vitest';
import { withHttps } from './url';

describe('withHttps', () => {
  it.each([
    ['www.williamturnergallery.com', 'https://www.williamturnergallery.com'],
    ['  venue.com/tickets?id=1 ', 'https://venue.com/tickets?id=1'],
    ['venue.com:8080/rsvp', 'https://venue.com:8080/rsvp'],
    ['//venue.com', 'https://venue.com'],
    ['https://venue.com', 'https://venue.com'],
    ['http://venue.com', 'http://venue.com'],
    ['Https://Venue.com/A', 'https://Venue.com/A'],
    ['', ''],
    ['   ', ''],
  ])('%j becomes %j', (typed, expected) => expect(withHttps(typed)).toBe(expected));

  it.each(['info@venue.com', 'mailto:info@venue.com', 'ftp://venue.com'])('leaves %j alone', (typed) =>
    expect(withHttps(typed)).toBe(typed));
});

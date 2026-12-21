import { describe, expect, it } from 'vitest';
import { cellOf, GENRE_MAP, mapEvent, type TmEvent } from './ticketmaster';
import { GENRES } from '../../../src/data/catalog';

const base: TmEvent = {
  id: 'tm1',
  name: 'Big Band Night',
  url: 'https://www.ticketmaster.com/event/tm1',
  dates: { start: { localDate: '2027-01-15', localTime: '19:30:00' }, status: { code: 'onsale' } },
  classifications: [{ segment: { name: 'Music' }, genre: { name: 'Jazz' }, subGenre: { name: 'Swing' } }],
  priceRanges: [{ min: 25, max: 60.5, currency: 'USD' }],
  images: [
    { url: 'https://img/small.jpg', width: 300, ratio: '16_9' },
    { url: 'https://img/big.jpg', width: 1024, ratio: '16_9' },
    { url: 'https://img/square.jpg', width: 2000, ratio: '1_1' },
  ],
  _embedded: { venues: [{ id: 'v9', name: 'Civic Hall', address: { line1: '1 Main St' }, city: { name: 'Springfield' }, state: { stateCode: 'IL' }, postalCode: '62701', location: { latitude: '39.80', longitude: '-89.64' } }] },
};

describe('mapEvent', () => {
  it('maps a concert', () => {
    const m = mapEvent(base)!;
    expect(m.venue).toEqual({ source: 'ticketmaster', external_id: 'v9', name: 'Civic Hall', type: 'Concert hall', address: '1 Main St, Springfield, IL, 62701', lat: 39.8, lng: -89.64 });
    expect(m.event).toMatchObject({
      external_id: 'tm1', category: 'concert', genres: ['Jazz'], start_date: '2027-01-15', start_time: '19:30', last_date: '2027-01-15',
      price: '$25 to $60.50', ticket_url: 'https://www.ticketmaster.com/event/tm1', image_url: 'https://img/big.jpg', status: 'live',
    });
  });

  it('sorts arts events into comedy, art, dance and theater', () => {
    const arts = (genre: string) => mapEvent({ ...base, classifications: [{ segment: { name: 'Arts & Theatre' }, genre: { name: genre } }] })!.event;
    expect(arts('Comedy').category).toBe('comedy');
    expect(arts('Fine Art').category).toBe('art_event');
    expect(arts('Dance').category).toBe('dance');
    expect(arts('Musical').category).toBe('theater');
    expect(arts('Comedy').genres).toEqual([]);
  });

  it('lists sports, with motorsports as automotive', () => {
    const sport = (genre: string) => mapEvent({ ...base, classifications: [{ segment: { name: 'Sports' }, genre: { name: genre } }] })!.event;
    expect(sport('Basketball').category).toBe('sports');
    expect(sport('Motorsports/Racing').category).toBe('automotive');
  });

  it('leaves out what it cannot show', () => {
    expect(mapEvent({ ...base, classifications: [{ segment: { name: 'Film' } }] })).toBeNull();
    expect(mapEvent({ ...base, dates: { ...base.dates, status: { code: 'cancelled' } } })).toBeNull();
    expect(mapEvent({ ...base, dates: { start: { localDate: '2027-01-15', dateTBA: true } } })).toBeNull();
    expect(mapEvent({ ...base, _embedded: { venues: [{ id: 'v', name: 'Nowhere' }] } })).toBeNull();
  });

  it('uses 7 PM when the time is not announced', () => {
    expect(mapEvent({ ...base, dates: { start: { localDate: '2027-01-15', timeTBA: true } } })!.event.start_time).toBe('19:00');
  });
});

describe('genre map', () => {
  it('only maps to genres the app has', () => {
    for (const g of Object.values(GENRE_MAP)) expect(GENRES).toContain(g);
  });
});

describe('cellOf', () => {
  it('groups nearby points into one cell', () => {
    expect(cellOf(39.81, -89.64)).toBe(cellOf(39.79, -89.66));
    expect(cellOf(39.81, -89.64)).not.toBe(cellOf(40.2, -89.64));
  });
});

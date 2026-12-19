// Sample content for the phase 1 prototype. Phase 2 replaces it with real listings.
// Dates are set relative to today so the prototype always has upcoming events,
// and venues sit a few miles around the person, wherever they are.
import type { EventSeries, Friend, Venue } from '../types';
import { addDays, today, weekday } from '../lib/dates';

export const VENUES: Venue[] = [
  { id: 'blue-room', name: 'The Blue Room', type: 'Bar & lounge', address: '[VENUE ADDRESS]', dx: 0.6, dy: 0.5 },
  { id: 'yoga-loft', name: 'Riverside Yoga Loft', type: 'Fitness studio', address: '[VENUE ADDRESS]', dx: 0.2, dy: -0.2 },
  { id: 'halcyon', name: 'Halcyon Gallery', type: 'Gallery', address: '[VENUE ADDRESS]', dx: -0.4, dy: 0.45 },
  { id: 'eastside-cc', name: 'Eastside Community Center', type: 'Community center', address: '[VENUE ADDRESS]', dx: -0.8, dy: -0.75 },
  { id: 'ironworks', name: 'Ironworks Fitness', type: 'Fitness studio', address: '[VENUE ADDRESS]', dx: 1.2, dy: -0.7 },
  { id: 'warehouse-9', name: 'Warehouse 9', type: 'Club', address: '[VENUE ADDRESS]', dx: -1.6, dy: 1.2 },
  { id: 'northgate', name: 'Northgate Museum', type: 'Museum', address: '[VENUE ADDRESS]', dx: 0.9, dy: 2.4 },
  { id: 'pulse', name: 'Pulse Cycle Studio', type: 'Fitness studio', address: '[VENUE ADDRESS]', dx: -0.3, dy: -0.4 },
  { id: 'substation', name: 'Substation Club', type: 'Club', address: '[VENUE ADDRESS]', dx: 2.6, dy: -1.7 },
  { id: 'maple-garden', name: 'Maple Street Garden', type: 'Outdoor & park', address: '[VENUE ADDRESS]', dx: 0.7, dy: -0.55 },
  { id: 'casa-luz', name: 'Casa Luz Ballroom', type: 'Concert hall', address: '[VENUE ADDRESS]', dx: -1.2, dy: -1.25 },
  { id: 'civic-hall', name: 'Civic Concert Hall', type: 'Concert hall', address: '[VENUE ADDRESS]', dx: 3.0, dy: 2.9 },
  { id: 'corner-stage', name: 'The Corner Stage', type: 'Theater', address: '[VENUE ADDRESS]', dx: -0.2, dy: -2.8 },
  { id: 'pier-plaza', name: 'Pier Street Plaza', type: 'Outdoor & park', address: '[VENUE ADDRESS]', dx: 1.9, dy: 1.4 },
  { id: 'oak-library', name: 'Oak Hill Library', type: 'Library', address: '[VENUE ADDRESS]', dx: -2.2, dy: 0.3 },
];

/** Sample listings. The Blue Room's are owned by the sample organizer account. */
export function sampleEvents(): EventSeries[] {
  const t = today();
  const d = (n: number) => addDays(t, n);
  const nextWeekday = (wd: number) => addDays(t, (wd - weekday(t) + 7) % 7);
  const base = { free: false, ages: 'All ages', description: '[EVENT DESCRIPTION FROM THE ORGANIZER]', status: 'live' as const };
  return [
    { ...base, id: 'jazz-trio', title: 'Late-Night Jazz Trio', category: 'concert', genres: ['Jazz'], venueId: 'blue-room', start: d(0), startTime: '21:30', endTime: '00:00', ages: '21+', organizerId: 'blue-room-org', price: '[PRICE]' },
    { ...base, id: 'blues-jam', title: 'Blues Jam Thursdays', category: 'concert', genres: ['Blues', 'Soul & Funk'], venueId: 'blue-room', start: nextWeekday(3), startTime: '20:00', ages: '21+', organizerId: 'blue-room-org', recurrence: { freq: 'weekly', interval: 1, weekdays: [3], ends: { kind: 'never' } } },
    { ...base, id: 'soul-funk', title: 'Soul & Funk Night', category: 'concert', genres: ['Soul & Funk', 'R&B'], venueId: 'blue-room', start: d(5), startTime: '22:00', ages: '21+', organizerId: 'blue-room-org' },
    { ...base, id: 'vinyasa', title: 'Sunrise Vinyasa Flow', category: 'workout', genres: [], venueId: 'yoga-loft', start: d(0), startTime: '07:00', organizerId: 'yoga-loft', recurrence: { freq: 'daily', interval: 1, skipWeekends: true, ends: { kind: 'never' } } },
    { ...base, id: 'printmakers', title: 'Open Studio Night: Local Printmakers', category: 'art', genres: [], venueId: 'halcyon', start: d(0), startTime: '18:00', free: true, organizerId: 'halcyon' },
    { ...base, id: 'food-drive', title: 'Winter Food Drive', category: 'community', genres: [], venueId: 'eastside-cc', start: d(1), startTime: '10:00', free: true, organizerId: 'eastside-cc' },
    { ...base, id: 'hiit', title: 'HIIT Bootcamp', category: 'workout', genres: [], venueId: 'ironworks', start: nextWeekday(1), startTime: '18:30', organizerId: 'ironworks', recurrence: { freq: 'weekly', interval: 1, weekdays: [1, 3], ends: { kind: 'count', count: 12 } } },
    { ...base, id: 'indie-showcase', title: 'Indie Rock Showcase: Four Bands', category: 'concert', genres: ['Indie', 'Rock'], venueId: 'warehouse-9', start: d(1), startTime: '20:00', ages: '18+', organizerId: 'warehouse-9' },
    { ...base, id: 'light-ledger', title: 'Opening Reception: Light & Ledger', category: 'art', genres: [], venueId: 'northgate', start: d(2), startTime: '19:00', free: true, organizerId: 'northgate' },
    { ...base, id: 'spin', title: 'Spin & Strength', category: 'workout', genres: [], venueId: 'pulse', start: d(3), startTime: '18:00', organizerId: 'pulse', recurrence: { freq: 'weekly', interval: 1, weekdays: [weekday(d(3))], ends: { kind: 'never' } } },
    { ...base, id: 'techno', title: 'Techno Night', category: 'concert', genres: ['Techno', 'Electronic'], venueId: 'substation', start: d(4), startTime: '23:00', ages: '21+', organizerId: 'substation' },
    { ...base, id: 'garden', title: 'Community Garden Cleanup', category: 'community', genres: [], venueId: 'maple-garden', start: d(5), startTime: '09:00', free: true, organizerId: 'maple-garden', recurrence: { freq: 'weekly', interval: 2, weekdays: [weekday(d(5))], ends: { kind: 'never' } } },
    { ...base, id: 'salsa', title: 'Salsa Social & Lesson', category: 'concert', genres: ['Latin'], venueId: 'casa-luz', start: d(5), startTime: '20:00', organizerId: 'casa-luz' },
    { ...base, id: 'symphony', title: 'Symphony Matinee', category: 'concert', genres: ['Classical'], venueId: 'civic-hall', start: d(6), startTime: '14:00', organizerId: 'civic-hall' },
    { ...base, id: 'open-mic', title: 'Comedy Open Mic', category: 'comedy', genres: [], venueId: 'corner-stage', start: d(1), startTime: '21:00', ages: '18+', free: true, organizerId: 'corner-stage' },
    { ...base, id: 'night-market', title: 'Night Market', category: 'food', genres: [], venueId: 'pier-plaza', start: d(1), startTime: '17:00', free: true, organizerId: 'pier-plaza', recurrence: { freq: 'weekly', interval: 1, weekdays: [weekday(d(1))], ends: { kind: 'never' } } },
    { ...base, id: 'river-festival', title: 'Winter Lights Festival', category: 'community', genres: [], venueId: 'pier-plaza', start: d(6), startTime: '16:00', free: true, organizerId: 'pier-plaza', recurrence: { freq: 'yearly', interval: 1, ends: { kind: 'never' } } },
    { ...base, id: 'zine-workshop', title: 'Zine-Making Workshop', category: 'talk', genres: [], venueId: 'oak-library', start: d(3), startTime: '15:00', free: true, organizerId: 'oak-library' },
    { ...base, id: 'nye-big-band', title: 'Big Band New Year', category: 'concert', genres: ['Jazz'], venueId: 'blue-room', start: d(12), startTime: '21:00', organizerId: 'blue-room-org', status: 'imported' },
    { ...base, id: 'songwriter', title: 'Winter Songwriter Series', category: 'concert', genres: ['Folk'], venueId: 'blue-room', start: d(20), startTime: '19:30', organizerId: 'blue-room-org', status: 'draft' },
  ];
}

/** The signed-in sample organizer, a venue. */
export const SAMPLE_ORGANIZER = { id: 'blue-room-org', name: 'The Blue Room', role: 'Venue', venueId: 'blue-room' };

/** Sample friends. Their plans point at event keys: `<series id>@<date>`. */
export function sampleFriends(): Friend[] {
  const t = today();
  const k = (id: string, n: number) => `${id}@${addDays(t, n)}`;
  return [
    { id: 'maya', name: 'Maya R.', initials: 'MR', color: '#1558B0', likes: ['Jazz', 'Latin', 'Art openings', 'Community'],
      plans: { [k('jazz-trio', 0)]: 'going', [k('light-ledger', 2)]: 'going', [k('garden', 5)]: 'interested', [k('salsa', 5)]: 'going' } },
    { id: 'jordan', name: 'Jordan T.', initials: 'JT', color: '#7A2FB0', likes: ['Indie', 'Techno'],
      plans: { [k('jazz-trio', 0)]: 'going', [k('salsa', 5)]: 'going', [k('indie-showcase', 1)]: 'going', [k('techno', 4)]: 'interested' } },
    { id: 'alex', name: 'Alex L.', initials: 'AL', color: '#1E6E3E', likes: ['Workout classes', 'Latin'],
      plans: { [k('jazz-trio', 0)]: 'interested', [k('salsa', 5)]: 'interested' } },
    { id: 'sam', name: 'Sam P.', initials: 'SP', color: '#4A4843', likes: ['Workout classes', 'Rock'],
      plans: { [k('spin', 3)]: 'going', [k('open-mic', 1)]: 'interested' } },
  ];
}

export const SAMPLE_REQUEST = { id: 'dani', name: 'Dani K.', initials: 'DK', color: '#A63A08', mutual: 3 };

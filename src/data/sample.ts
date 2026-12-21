// Made-up people and organizer for the website preview (demo mode). The events are real:
// see losAngeles.ts. Friends' plans point at event keys: `<series id>@<date>`.
import type { Friend } from '../types';

/** The signed-in sample organizer, a venue. */
export const SAMPLE_ORGANIZER = { id: 'blue-room-org', name: 'The Blue Room', role: 'Venue', venueId: 'blue-room' };

/** Sample friends (made up), with plans for real Los Angeles events. */
export function sampleFriends(): Friend[] {
  return [
    { id: 'maya', name: 'Maya R.', initials: 'MR', color: '#1558B0', likes: ['Jazz', 'Latin', 'Art openings', 'Community'],
      plans: { 'la-nyela-2027@2026-12-31': 'going', 'la-rolon-boulevard@2027-01-08': 'going', 'la-smorgasburg@2027-01-03': 'interested', 'la-art-show-2027@2027-01-09': 'going' } },
    { id: 'jordan', name: 'Jordan T.', initials: 'JT', color: '#7A2FB0', likes: ['Indie', 'Pop'],
      plans: { 'la-nyela-2027@2026-12-31': 'going', 'la-lord-huron-wiltern@2027-01-11': 'going', 'la-vansire@2027-01-29': 'going', 'la-bree-runway@2027-01-23': 'interested' } },
    { id: 'alex', name: 'Alex L.', initials: 'AL', color: '#1E6E3E', likes: ['Workout classes', 'Country'],
      plans: { 'la-grand-park-wellness@2027-01-06': 'going', 'la-brandy-clark@2027-01-22': 'interested', 'la-mdr-nye@2026-12-31': 'interested' } },
    { id: 'sam', name: 'Sam P.', initials: 'SP', color: '#4A4843', likes: ['Comedy', 'Food & markets'],
      plans: { 'la-gulman-7th-hour@2027-01-09': 'going', 'la-hollywood-fm@2026-12-27': 'interested', 'la-snammys@2027-01-30': 'interested' } },
  ];
}

export const SAMPLE_REQUEST = { id: 'dani', name: 'Dani K.', initials: 'DK', color: '#A63A08', mutual: 3 };

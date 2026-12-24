// Real Los Angeles listings, gathered from each event's official page on Dec 21, 2026.
// Only facts are copied (name, date, time, place, price, ages, link); descriptions are our own words.
// Every organizer below can claim their listings with a private link (see supabase/seed and outreach/).
// Coordinates are approximate (to about a block), taken from the street address.
import type { EventSeries, Venue } from '../types';

export const LA_CHECKED_ON = '2026-12-21';

/** Downtown Los Angeles: where the website searches from until the person picks somewhere else. */
export const LA_CENTER = { lat: 34.0522, lng: -118.2437, label: 'Downtown Los Angeles' };

/** Places the person can search from on the website (no map search needed). */
export const LA_AREAS = [
  LA_CENTER,
  { lat: 34.1016, lng: -118.3267, label: 'Hollywood' },
  { lat: 34.0736, lng: -118.3614, label: 'Mid-City & Fairfax' },
  { lat: 34.0779, lng: -118.2606, label: 'Echo Park & Silver Lake' },
  { lat: 34.0195, lng: -118.4912, label: 'Santa Monica' },
  { lat: 33.9803, lng: -118.4517, label: 'Marina del Rey & Venice' },
  { lat: 34.1478, lng: -118.1445, label: 'Pasadena' },
];

export interface LaOrganizer {
  id: string;
  name: string;
  role: string;
  website: string;
  /** Their public contact page, for the claim invitation. */
  contactUrl: string;
}

export const LA_ORGANIZERS: LaOrganizer[] = [
  { id: 'la-grand-park', name: 'Gloria Molina Grand Park', role: 'Venue', website: 'https://grandparkla.org', contactUrl: 'https://grandparkla.org/contact-us/' },
  { id: 'la-art-show', name: 'LA Art Show', role: 'Promoter', website: 'https://www.laartshow.com', contactUrl: 'https://www.laartshow.com' },
  { id: 'la-live-nation-wiltern', name: 'Live Nation – The Wiltern', role: 'Promoter', website: 'https://www.livenation.com', contactUrl: 'https://www.livenation.com' },
  { id: 'la-bellwether', name: 'The Bellwether', role: 'Venue', website: 'https://thebellwetherla.com', contactUrl: 'https://thebellwetherla.com' },
  { id: 'la-regent', name: 'The Regent Theater', role: 'Venue', website: 'https://www.axs.com', contactUrl: 'https://www.axs.com' },
  { id: 'la-dynasty', name: 'Dynasty Typewriter', role: 'Venue', website: 'https://www.dynastytypewriter.com', contactUrl: 'https://www.dynastytypewriter.com/faq' },
  { id: 'la-largo', name: 'Largo at the Coronet', role: 'Venue', website: 'https://largo-la.com', contactUrl: 'https://largo-la.com' },
  { id: 'la-tag', name: 'TAG – The Artists Gallery', role: 'Venue', website: 'https://www.taggallery.net', contactUrl: 'https://www.taggallery.net' },
  { id: 'la-charlie-james', name: 'Charlie James Gallery', role: 'Venue', website: 'https://www.cjamesgallery.com', contactUrl: 'https://www.cjamesgallery.com/gallery' },
  { id: 'la-tournament-of-roses', name: 'Tournament of Roses', role: 'Promoter', website: 'https://tournamentofroses.com', contactUrl: 'https://tournamentofroses.com' },
  { id: 'la-beaches-harbors', name: 'LA County Beaches & Harbors', role: 'Promoter', website: 'https://beaches.lacounty.gov', contactUrl: 'https://beaches.lacounty.gov' },
  { id: 'la-smorgasburg', name: 'Smorgasburg LA', role: 'Promoter', website: 'https://la.smorgasburg.com', contactUrl: 'https://la.smorgasburg.com' },
  { id: 'la-food-access', name: 'Food Access LA (Hollywood Farmers Market)', role: 'Promoter', website: 'https://www.hollywoodfarmersmarket.org', contactUrl: 'https://seela.org' },
  { id: 'la-el-pueblo', name: 'El Pueblo de Los Angeles Historical Monument', role: 'Venue', website: 'https://elpueblo.lacity.gov', contactUrl: 'https://elpueblo.lacity.gov/about-us' },
  { id: 'la-exchange', name: 'Exchange LA', role: 'Venue', website: 'https://exchangela.com', contactUrl: 'https://exchangela.com/faq' },
  { id: 'la-lakers', name: 'Los Angeles Lakers', role: 'Team', website: 'https://www.nba.com/lakers', contactUrl: 'https://www.nba.com/lakers' },
  { id: 'la-petersen', name: 'Petersen Automotive Museum', role: 'Venue', website: 'https://petersen.org', contactUrl: 'https://petersen.org' },
  { id: 'la-music-center', name: 'The Music Center', role: 'Venue', website: 'https://www.musiccenter.org', contactUrl: 'https://www.musiccenter.org' },
  { id: 'la-sm-farmers-markets', name: 'Santa Monica Farmers Markets', role: 'Promoter', website: 'https://www.santamonica.gov/farmersmarket', contactUrl: 'https://www.santamonica.gov/farmersmarket' },
  { id: 'la-anime-la', name: 'Animé Los Angeles', role: 'Promoter', website: 'https://animelosangeles.org', contactUrl: 'https://animelosangeles.org' },
  { id: 'la-da-poetry-lounge', name: 'Da Poetry Lounge', role: 'Promoter', website: 'https://dapoetrylounge.com', contactUrl: 'https://dapoetrylounge.com' },
  { id: 'la-melrose-trading-post', name: 'Melrose Trading Post', role: 'Promoter', website: 'https://melrosetradingpost.org', contactUrl: 'https://melrosetradingpost.org' },
  { id: 'la-brass-monkey', name: 'Cafe Brass Monkey', role: 'Venue', website: 'https://www.cafebrassmonkey.com', contactUrl: 'https://www.cafebrassmonkey.com' },
  { id: 'la-westside-westies', name: 'Westside Westies', role: 'Promoter', website: 'https://www.meetup.com/westside-westies/', contactUrl: 'https://www.meetup.com/westside-westies/' },
  { id: 'la-giving-naam', name: 'Giving Naam Wellness', role: 'Promoter', website: 'https://givingnaam-wellness.teachable.com', contactUrl: 'https://givingnaam-wellness.teachable.com' },
  { id: 'la-running-club', name: 'Los Angeles Running Club', role: 'Promoter', website: 'https://runsignup.com/MemberOrg/LosAngelesRunningClub', contactUrl: 'https://runsignup.com/MemberOrg/LosAngelesRunningClub' },
  { id: 'la-el-floridita', name: 'El Floridita', role: 'Venue', website: 'https://www.elfloridita.com', contactUrl: 'https://www.elfloridita.com' },
  { id: 'la-regen-projects', name: 'Regen Projects', role: 'Venue', website: 'https://www.regenprojects.com', contactUrl: 'https://www.regenprojects.com' },
];

type LaVenue = Omit<Venue, 'dx' | 'dy'> & { lat: number; lng: number };

export const LA_VENUES: LaVenue[] = [
  { id: 'la-v-grand-park', name: 'Gloria Molina Grand Park', type: 'Outdoor & park', address: '200 N Grand Ave, Los Angeles, CA 90012', lat: 34.0566, lng: -118.2468, organizerId: 'la-grand-park' },
  { id: 'la-v-convention-center', name: 'LA Convention Center, West Hall', type: 'Gallery', address: '1201 S Figueroa St, Los Angeles, CA 90015', lat: 34.0403, lng: -118.2696 },
  { id: 'la-v-wiltern', name: 'The Wiltern', type: 'Concert hall', address: '3790 Wilshire Blvd, Los Angeles, CA 90010', lat: 34.0617, lng: -118.3089 },
  { id: 'la-v-bellwether', name: 'The Bellwether', type: 'Concert hall', address: '333 S Boylston St, Los Angeles, CA 90017', lat: 34.0566, lng: -118.2595, organizerId: 'la-bellwether' },
  { id: 'la-v-regent', name: 'The Regent Theater', type: 'Concert hall', address: '448 S Main St, Los Angeles, CA 90013', lat: 34.0471, lng: -118.2481, organizerId: 'la-regent' },
  { id: 'la-v-dynasty', name: 'Dynasty Typewriter at the Hayworth', type: 'Theater', address: '2511 Wilshire Blvd, Los Angeles, CA 90057', lat: 34.0603, lng: -118.2812, organizerId: 'la-dynasty' },
  { id: 'la-v-largo', name: 'Largo at the Coronet', type: 'Theater', address: '366 N La Cienega Blvd, Los Angeles, CA 90048', lat: 34.0794, lng: -118.3762, organizerId: 'la-largo' },
  { id: 'la-v-tag', name: 'TAG Gallery', type: 'Gallery', address: '5458 Wilshire Blvd, Los Angeles, CA 90036', lat: 34.0623, lng: -118.3497, organizerId: 'la-tag' },
  { id: 'la-v-charlie-james', name: 'Charlie James Gallery', type: 'Gallery', address: '961 Chung King Rd, Los Angeles, CA 90012', lat: 34.0647, lng: -118.2389, organizerId: 'la-charlie-james' },
  { id: 'la-v-rose-parade', name: 'Rose Parade route (Orange Grove & Colorado)', type: 'Outdoor & park', address: 'Orange Grove Blvd & Colorado Blvd, Pasadena, CA', lat: 34.1457, lng: -118.1597 },
  { id: 'la-v-floatfest', name: 'Floatfest (Sierra Madre & Washington)', type: 'Outdoor & park', address: 'E Sierra Madre Blvd & E Washington Blvd, Pasadena, CA', lat: 34.1688, lng: -118.1045 },
  { id: 'la-v-burton-chace', name: 'Burton Chace Park', type: 'Outdoor & park', address: '13650 Mindanao Way, Marina del Rey, CA 90292', lat: 33.9785, lng: -118.4466, organizerId: 'la-beaches-harbors' },
  { id: 'la-v-row-dtla', name: 'ROW DTLA', type: 'Outdoor & park', address: '777 S Alameda St, Los Angeles, CA 90021', lat: 34.0336, lng: -118.2397 },
  { id: 'la-v-hollywood-fm', name: 'Hollywood Farmers Market', type: 'Outdoor & park', address: '1600 Ivar Ave, Los Angeles, CA 90028', lat: 34.0995, lng: -118.3291, organizerId: 'la-food-access' },
  { id: 'la-v-olvera', name: 'Olvera Street', type: 'Outdoor & park', address: '125 Paseo De La Plaza, Los Angeles, CA 90012', lat: 34.0574, lng: -118.2378, organizerId: 'la-el-pueblo' },
  { id: 'la-v-exchange', name: 'Exchange LA', type: 'Dance club', address: '618 S Spring St, Los Angeles, CA 90014', lat: 34.0453, lng: -118.2511, organizerId: 'la-exchange' },
  { id: 'la-v-crypto-arena', name: 'Crypto.com Arena', type: 'Arena & stadium', address: '1111 S Figueroa St, Los Angeles, CA 90015', lat: 34.043, lng: -118.2673 },
  { id: 'la-v-petersen', name: 'Petersen Automotive Museum', type: 'Museum', address: '6060 Wilshire Blvd, Los Angeles, CA 90036', lat: 34.0623, lng: -118.3612, organizerId: 'la-petersen' },
  { id: 'la-v-ahmanson', name: 'Ahmanson Theatre', type: 'Theater', address: '135 N Grand Ave, Los Angeles, CA 90012', lat: 34.0573, lng: -118.2479, organizerId: 'la-music-center' },
  { id: 'la-v-sm-downtown-fm', name: 'Santa Monica Downtown Farmers Market', type: 'Outdoor & park', address: 'Arizona Ave & 3rd St, Santa Monica, CA 90401', lat: 34.0175, lng: -118.4965, organizerId: 'la-sm-farmers-markets' },
  { id: 'la-v-sm-main-st-fm', name: 'Main Street Farmers Market', type: 'Outdoor & park', address: '2640 Main St, Santa Monica, CA 90405', lat: 33.9993, lng: -118.4806, organizerId: 'la-sm-farmers-markets' },
  { id: 'la-v-long-beach-cc', name: 'Long Beach Convention Center', type: 'Community center', address: '300 E Ocean Blvd, Long Beach, CA 90802', lat: 33.7637, lng: -118.1891 },
  { id: 'la-v-greenway', name: 'Greenway Court Theatre', type: 'Theater', address: '544 N Fairfax Ave, Los Angeles, CA 90036', lat: 34.0807, lng: -118.3613 },
  { id: 'la-v-fairfax-hs', name: 'Fairfax High School (Melrose Trading Post)', type: 'Outdoor & park', address: '544 N Fairfax Ave, Los Angeles, CA 90036', lat: 34.0817, lng: -118.3617, organizerId: 'la-melrose-trading-post' },
  { id: 'la-v-brass-monkey', name: 'Cafe Brass Monkey', type: 'Bar & lounge', address: '3440 Wilshire Blvd, Los Angeles, CA 90010', lat: 34.0617, lng: -118.2991, organizerId: 'la-brass-monkey' },
  { id: 'la-v-third-st-promenade', name: 'Third Street Promenade (meet at 1219 3rd St)', type: 'Outdoor & park', address: '1219 3rd St, Santa Monica, CA 90401', lat: 34.0171, lng: -118.4977 },
  { id: 'la-v-palisades-park', name: 'Palisades Park (Ocean Ave, just south of Idaho)', type: 'Outdoor & park', address: 'Ocean Ave & Idaho Ave, Santa Monica, CA 90401', lat: 34.0227, lng: -118.5057 },
  { id: 'la-v-playa-vista-elementary', name: 'Playa Vista Elementary School (parking lot)', type: 'Outdoor & park', address: '13150 Bluff Creek Dr, Playa Vista, CA 90094', lat: 33.9743, lng: -118.4186 },
  { id: 'la-v-el-floridita', name: 'El Floridita', type: 'Bar & lounge', address: '1253 N Vine St, Los Angeles, CA 90038', lat: 34.0937, lng: -118.3268, organizerId: 'la-el-floridita' },
  { id: 'la-v-regen-projects', name: 'Regen Projects', type: 'Gallery', address: '6750 Santa Monica Blvd, Los Angeles, CA 90038', lat: 34.0907, lng: -118.3369, organizerId: 'la-regen-projects' },
];

const CHECK = 'Details from the official event page. Times and prices can change, so check there before you go.';

const ev = (e: Omit<EventSeries, 'status' | 'source' | 'description'> & { note?: string }): EventSeries => {
  const { note, ...rest } = e;
  return { ...rest, status: 'live', source: 'web', description: note ? `${note} ${CHECK}` : CHECK };
};

export const LA_EVENTS: EventSeries[] = [
  // Community
  ev({ id: 'la-nyela-2027', title: 'NYELA Countdown to 2027', category: 'community', genres: [], venueId: 'la-v-grand-park', start: '2026-12-31', startTime: '20:00', endTime: '01:00', free: true, ages: 'All ages', organizerId: 'la-grand-park', ticketUrl: 'https://grandparkla.org/nyela', note: 'Free. RSVP on the event page.' }),
  ev({ id: 'la-mdr-nye', title: 'Marina del Rey NYE Fireworks & Glow Party', category: 'community', genres: [], venueId: 'la-v-burton-chace', start: '2026-12-31', startTime: '19:00', endTime: '00:00', free: true, ages: 'All ages', organizerId: 'la-beaches-harbors', ticketUrl: 'https://beaches.lacounty.gov/nye/', note: 'One 10-minute fireworks show at 11:59 PM, launched from the south jetty. No 9 PM show. The park’s 90-minute lot is closed to event parking.' }),
  ev({ id: 'la-rose-parade-138', title: '138th Rose Parade', category: 'community', genres: [], venueId: 'la-v-rose-parade', start: '2027-01-01', startTime: '08:00', endTime: '10:00', free: true, ages: 'All ages', organizerId: 'la-tournament-of-roses', ticketUrl: 'https://tournamentofroses.com/event/rose-parade/' }),
  ev({ id: 'la-floatfest-2027', title: 'Floatfest: A Rose Parade Showcase', category: 'community', genres: [], venueId: 'la-v-floatfest', start: '2027-01-01', startTime: '13:30', extraDates: ['2027-01-02', '2027-01-03'], free: false, price: 'Tickets required', ages: 'All ages', organizerId: 'la-tournament-of-roses', ticketUrl: 'https://tournamentofroses.com/event/floatfest-a-rose-parade-showcase/', note: 'Opens 1:30 PM on Jan 1, 9 AM–5 PM on Jan 2, and closes 4 PM on Jan 3.' }),
  ev({ id: 'la-las-posadas-2026', title: 'Las Posadas on Olvera Street', category: 'community', genres: [], venueId: 'la-v-olvera', start: '2026-12-16', startTime: '18:00', recurrence: { freq: 'daily', interval: 1, ends: { kind: 'date', date: '2026-12-24' } }, free: true, ages: 'All ages', organizerId: 'la-el-pueblo', ticketUrl: 'https://elpueblo.lacity.gov/articles/las-posadas-olvera-street', note: 'Nightly candlelight procession with music and folklórico dance. Free.' }),

  // Workout
  ev({ id: 'la-grand-park-wellness', title: 'Wellness Break: Free Outdoor Yoga', category: 'yoga', genres: [], venueId: 'la-v-grand-park', start: '2026-12-23', startTime: '12:00', endTime: '12:45', recurrence: { freq: 'weekly', interval: 1, weekdays: [2, 4], ends: { kind: 'never' } }, cancelledDates: ['2026-12-23', '2026-12-25', '2026-12-30', '2027-01-01'], free: true, ages: 'All ages', organizerId: 'la-grand-park', ticketUrl: 'https://grandparkla.org/wellnessbreak', note: 'On the performance lawn between Grand Ave and Hill St. Mats provided; all levels.' }),

  // Food & markets
  ev({ id: 'la-smorgasburg', title: 'Smorgasburg LA', category: 'food', genres: [], venueId: 'la-v-row-dtla', start: '2026-12-27', startTime: '10:00', endTime: '16:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [6], ends: { kind: 'never' } }, free: true, ages: 'All ages', organizerId: 'la-smorgasburg', ticketUrl: 'https://la.smorgasburg.com', note: 'Free entry, every Sunday.' }),
  ev({ id: 'la-hollywood-fm', title: 'Hollywood Farmers Market', category: 'farmers_market', genres: [], venueId: 'la-v-hollywood-fm', start: '2026-12-27', startTime: '08:00', endTime: '13:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [6], ends: { kind: 'never' } }, free: true, ages: 'All ages', organizerId: 'la-food-access', ticketUrl: 'https://www.hollywoodfarmersmarket.org/plan-your-visit', note: 'Every Sunday at Ivar & Selma. Two blocks from Metro Hollywood/Vine.' }),

  // Art
  ev({ id: 'la-art-show-opening', title: 'LA Art Show 2027: Opening Night', category: 'art_event', genres: [], venueId: 'la-v-convention-center', start: '2027-01-06', startTime: '18:00', endTime: '22:00', free: false, price: '$250', ages: 'See event page', organizerId: 'la-art-show', ticketUrl: 'https://www.laartshow.com/hours-location/' }),
  ev({ id: 'la-art-show-2027', title: 'LA Art Show 2027', category: 'art_event', genres: [], venueId: 'la-v-convention-center', start: '2027-01-07', startTime: '12:00', endTime: '19:00', extraDates: ['2027-01-08', '2027-01-09', '2027-01-10'], free: false, price: '$40', ages: 'See event page', organizerId: 'la-art-show', ticketUrl: 'https://www.laartshow.com/hours-location/', note: 'General admission $40.' }),
  ev({ id: 'la-rolon-boulevard', title: 'Carlos Rolón: Boulevard of Dreams – Opening Reception', category: 'art', genres: [], venueId: 'la-v-charlie-james', start: '2027-01-08', startTime: '17:00', endTime: '20:00', free: false, ages: 'See event page', organizerId: 'la-charlie-james', ticketUrl: 'https://www.cjamesgallery.com/exhibitions/boulevardofdreams', note: 'The show runs Jan 8 – Feb 6, 2027.' }),
  ev({ id: 'la-tag-open-2027', title: 'TAG L.A. Open 2027: Awards Reception', category: 'art', genres: [], venueId: 'la-v-tag', start: '2027-01-09', startTime: '17:00', endTime: '20:00', free: false, ages: 'See event page', organizerId: 'la-tag', ticketUrl: 'https://www.taggallery.net/la-open-2027', note: 'The exhibition runs Jan 6–22, 2027.' }),

  // Concerts
  ev({ id: 'la-lord-huron-wiltern', title: 'An Evening with Lord Huron', category: 'concert', genres: ['Indie', 'Folk'], venueId: 'la-v-wiltern', start: '2027-01-10', startTime: '20:00', extraDates: ['2027-01-11', '2027-01-12'], free: false, ages: 'See event page', organizerId: 'la-live-nation-wiltern', ticketUrl: 'https://www.livenation.com/event/vvG10Z_2UgkFzf/an-evening-with-lord-huron', note: 'Jan 10 is sold out. The band’s site lists 8 PM; the ticket seller lists 6:30 PM.' }),
  ev({ id: 'la-brandy-clark', title: 'Brandy Clark – Take Flight World Tour', category: 'concert', genres: ['Country'], venueId: 'la-v-bellwether', start: '2027-01-22', startTime: '20:00', free: false, price: '$41–55', ages: 'All ages', organizerId: 'la-bellwether', ticketUrl: 'https://thebellwetherla.com/events/brandy-clark-270122', note: 'Doors 7 PM. With The Carlile Family Band.' }),
  ev({ id: 'la-bree-runway', title: 'Bree Runway', category: 'concert', genres: ['Pop', 'Hip-Hop'], venueId: 'la-v-regent', start: '2027-01-23', startTime: '21:00', free: false, ages: 'See event page', organizerId: 'la-regent', ticketUrl: 'https://www.axs.com/events/1637220/bree-runway-tickets' }),
  ev({ id: 'la-vansire', title: 'Vansire', category: 'concert', genres: ['Indie'], venueId: 'la-v-regent', start: '2027-01-29', startTime: '20:00', free: false, ages: 'See event page', organizerId: 'la-regent', ticketUrl: 'https://www.axs.com/events/1546112/vansire-tickets' }),

  // Comedy
  ev({ id: 'la-gulman-7th-hour', title: 'Gary Gulman’s 7th Hour', category: 'comedy', genres: [], venueId: 'la-v-largo', start: '2027-01-09', startTime: '19:00', extraDates: ['2027-01-10'], free: false, ages: 'See event page', organizerId: 'la-largo', ticketUrl: 'https://largo-la.com/', note: 'Will call 6 PM, doors 6:30 PM.' }),
  ev({ id: 'la-great-moments-comedy', title: 'Great Moments in Comedy Made Worse', category: 'comedy', genres: [], venueId: 'la-v-dynasty', start: '2027-01-14', startTime: '19:00', free: false, ages: 'See event page', organizerId: 'la-dynasty', ticketUrl: 'https://www.axs.com/events/1720522/great-moments-in-comedy-made-worse-tickets' }),
  ev({ id: 'la-star-wars-live-read', title: 'Star Wars Mystery Live Read', category: 'comedy', genres: [], venueId: 'la-v-dynasty', start: '2027-01-23', startTime: '19:00', free: false, ages: 'See event page', organizerId: 'la-dynasty', ticketUrl: 'https://calendar.dynastytypewriter.com/' }),
  ev({ id: 'la-alex-pearlman', title: 'Alex Pearlman', category: 'comedy', genres: [], venueId: 'la-v-dynasty', start: '2027-01-28', startTime: '19:00', free: false, ages: 'See event page', organizerId: 'la-dynasty', ticketUrl: 'https://calendar.dynastytypewriter.com/shows/alex-pearlman-28-jan', note: 'Doors 6 PM.' }),
  ev({ id: 'la-snammys', title: 'The Snammys', category: 'comedy', genres: [], venueId: 'la-v-dynasty', start: '2027-01-30', startTime: '19:00', free: false, ages: 'See event page', organizerId: 'la-dynasty', ticketUrl: 'https://calendar.dynastytypewriter.com/shows/the-snammys-30-jan' }),

  // EDM & DJ nights at Exchange LA (ages 21+, 10 PM)
  ev({ id: 'la-exchange-dj-isaac', title: 'DJ Isaac', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2026-12-25', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/dj-isaac-hardstyle-dj-music-concert-show-tonight-tomorrow-2026-december-25-best-night-club-near-me-los-angeles/', note: 'With Soren, Inner Demonz and Lucky Rabbit.' }),
  ev({ id: 'la-exchange-gasolina', title: 'Gasolina', category: 'concert', genres: ['Latin', 'DJ'], venueId: 'la-v-exchange', start: '2026-12-26', startTime: '22:00', free: true, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/gasolina-los-angeles-2026-december-26/', note: 'Free entry with RSVP.' }),
  ev({ id: 'la-exchange-maddix-nye', title: 'Maddix: New Year’s Eve', category: 'concert', genres: ['EDM', 'Techno'], venueId: 'la-v-exchange', start: '2026-12-31', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/maddix-edm-dj-music-concert-show-tonight-tomorrow-2026-nye-december-31-best-night-club-near-me-los-angeles/', note: 'With Tavatli.' }),
  ev({ id: 'la-exchange-eli-fur', title: 'Eli & Fur: New Year’s Day', category: 'concert', genres: ['House', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-01', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/eli-and-fur-house-dj-music-concert-show-tonight-tomorrow-2027-january-1-best-night-club-near-me-los-angeles/' }),
  ev({ id: 'la-exchange-timmy-trumpet', title: 'Timmy Trumpet', category: 'concert', genres: ['EDM'], venueId: 'la-v-exchange', start: '2027-01-02', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/timmy-trumpet-edm-dj-music-concert-show-tonight-tomorrow-2027-january-2-best-night-club-near-me-los-angeles/', note: 'With BLKLGHT and Timmy Too Turnt.' }),
  ev({ id: 'la-exchange-luca-lush', title: 'Luca Lush', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-08', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/luca-lush-techno-dj-music-concert-show-tonight-tomorrow-2027-jan-8-best-night-club-near-me-los-angeles/', note: 'With Angel Cannon, Amayah and Lonzo.' }),
  ev({ id: 'la-exchange-space-yacht', title: 'Space Yacht: Big Bass Ting (12-Year Anniversary)', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-09', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/space-yacht-big-bass-ting-12-year-anniversary-party-los-angeles-2027-january-9/' }),
  ev({ id: 'la-exchange-pawlowski', title: 'Pawlowski x Airod x Flash Gea', category: 'concert', genres: ['Techno', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-15', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/pawlowski-x-airod-x-flash-gea-edm-dj-music-concert-show-tonight-tomorrow-2027-jan-15-best-night-club-near-me-los-angeles/' }),
  ev({ id: 'la-exchange-cyclops', title: 'Cyclops 360°', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-16', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/cyclops-bass-dj-music-concert-show-tonight-tomorrow-2027-january-16-best-night-club-near-me-los-angeles/', note: 'Special guests ProbCause and DMZ News Official.' }),
  ev({ id: 'la-exchange-reggaeton-rave', title: 'Reggaeton Rave', category: 'concert', genres: ['Latin', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-17', startTime: '22:00', free: true, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/reggaeton-rave-los-angeles-2027-january-17/', note: 'Free entry with RSVP.' }),
  ev({ id: 'la-exchange-frontliner', title: 'Frontliner + Vertile', category: 'concert', genres: ['EDM'], venueId: 'la-v-exchange', start: '2027-01-22', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/frontliner-vertile-los-angeles-2027-january-22/' }),
  ev({ id: 'la-exchange-rommii', title: 'ROMMII 360°', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-23', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/rommii-edm-dj-music-concert-show-tonight-tomorrow-2027-january-23-best-night-club-near-me-los-angeles/' }),
  ev({ id: 'la-exchange-marie-vaunt', title: 'Marie Vaunt', category: 'concert', genres: ['Techno', 'DJ'], venueId: 'la-v-exchange', start: '2027-01-29', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/marie-vaunt-w-t78-b2b-asys-los-angeles-2027-january-29/', note: 'With T78 b2b A*S*Y*S, Akona and Hikari Nova.' }),
  ev({ id: 'la-exchange-tynan', title: 'Tynan', category: 'concert', genres: ['EDM'], venueId: 'la-v-exchange', start: '2027-01-30', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/tynan-bass-dj-music-concert-show-tonight-tomorrow-2027-january-30-best-night-club-near-me-los-angeles/', note: 'With Stoned Level b2b BLVNKSPVCE and Fraxure.' }),
  ev({ id: 'la-exchange-hvdes', title: 'HVDES with Johnny Health', category: 'concert', genres: ['EDM'], venueId: 'la-v-exchange', start: '2027-02-05', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/hvdes-bass-dj-music-concert-show-tonight-tomorrow-2027-february-5-best-night-club-near-me-los-angeles/', note: 'With Osyris and TINYKVT.' }),
  ev({ id: 'la-exchange-sidequest', title: 'Sidequest 360°', category: 'concert', genres: ['EDM', 'DJ'], venueId: 'la-v-exchange', start: '2027-02-19', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/sidequest-360-los-angeles-2027-february-19/' }),
  ev({ id: 'la-exchange-nikolina', title: 'NIKOLINA (All Night Long)', category: 'concert', genres: ['Techno', 'DJ'], venueId: 'la-v-exchange', start: '2027-02-26', startTime: '22:00', free: false, ages: '21+', organizerId: 'la-exchange', ticketUrl: 'https://exchangela.com/event/nikolina-all-night-long-los-angeles-2027-february-26/' }),

  // Sports
  ev({ id: 'la-lakers-celtics-2027-01-07', title: 'Lakers vs. Boston Celtics', category: 'sports', genres: [], venueId: 'la-v-crypto-arena', start: '2027-01-07', startTime: '19:00', free: false, ages: 'All ages', organizerId: 'la-lakers', ticketUrl: 'https://www.nba.com/lakers/schedule' }),
  ev({ id: 'la-lakers-clippers-2027-02-10', title: 'Lakers vs. LA Clippers', category: 'sports', genres: [], venueId: 'la-v-crypto-arena', start: '2027-02-10', startTime: '19:00', free: false, ages: 'All ages', organizerId: 'la-lakers', ticketUrl: 'https://www.nba.com/clippers/game/0022600793-clippers-vs-lakers-los-angeles-ca-02-10-2027/event-details' }),

  // Automotive
  ev({ id: 'la-petersen-roadside-workshop', title: 'Roadside Assistance Workshop', category: 'automotive', genres: [], venueId: 'la-v-petersen', start: '2027-01-02', startTime: '09:00', endTime: '12:00', free: true, ages: 'See event page', organizerId: 'la-petersen', ticketUrl: 'https://petersen.org/pages/museum-events', note: 'A free hands-on workshop on handling car trouble on the road.' }),
  ev({ id: 'la-petersen-mini-motors', title: 'Mini Motors: California Roadtrip', category: 'automotive', genres: [], venueId: 'la-v-petersen', start: '2027-01-02', startTime: '10:30', endTime: '11:30', free: true, ages: 'Kids & families', organizerId: 'la-petersen', ticketUrl: 'https://petersen.org/pages/museum-events', note: 'A family program in the museum’s Discovery Center.' }),

  // Dance
  ev({ id: 'la-the-surge-ahmanson', title: 'Sonya Tayeh: The Surge – An Ode to Sinéad O’Connor', category: 'dance', genres: [], venueId: 'la-v-ahmanson', start: '2027-01-15', startTime: '19:30', extraDates: ['2027-01-16', '2027-01-17'], free: false, price: 'From $25', ages: 'See event page', organizerId: 'la-music-center', ticketUrl: 'https://www.musiccenter.org', note: 'Ten women dance to the music of Sinéad O’Connor. The Sunday, Jan 17 show starts at 2 PM.' }),

  // Farmers markets
  ev({ id: 'la-sm-downtown-fm', title: 'Santa Monica Downtown Farmers Market', category: 'farmers_market', genres: [], venueId: 'la-v-sm-downtown-fm', start: '2026-12-23', startTime: '08:00', endTime: '13:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [2], ends: { kind: 'never' } }, free: true, ages: 'All ages', organizerId: 'la-sm-farmers-markets', ticketUrl: 'https://www.santamonica.gov/places/farmers-markets/downtown-farmers-market', note: 'Every Wednesday on Arizona Ave. The city posts holiday closures on this page.' }),
  ev({ id: 'la-sm-main-st-fm', title: 'Main Street Farmers Market', category: 'farmers_market', genres: [], venueId: 'la-v-sm-main-st-fm', start: '2026-12-27', startTime: '08:30', endTime: '13:30', recurrence: { freq: 'weekly', interval: 1, weekdays: [6], ends: { kind: 'never' } }, free: true, ages: 'All ages', organizerId: 'la-sm-farmers-markets', ticketUrl: 'https://www.santamonica.gov/places/farmers-markets/main-street-farmers-market', note: 'Every Sunday in Santa Monica’s Main Street neighborhood. The city posts holiday closures on this page.' }),

  // Fashion
  ev({ id: 'la-anime-la-fashion-show-2027', title: 'Animé Los Angeles Fashion Show', category: 'fashion', genres: [], venueId: 'la-v-long-beach-cc', start: '2027-01-08', startTime: '16:30', free: false, price: 'Convention badge required', ages: 'See event page', organizerId: 'la-anime-la', ticketUrl: 'https://animelosangeles.org/project/fashion-show/', note: 'Anime- and cosplay-inspired runway on the convention’s main stage. Animé Los Angeles runs Jan 7–10, 2027.' }),

  // Weekly regulars (checked Dec 22, 2026)
  ev({ id: 'la-dpl-open-mic', title: 'Da Poetry Lounge Open Mic', category: 'open_mic', extraTypes: ['poetry'], genres: [], venueId: 'la-v-greenway', start: '2026-12-22', startTime: '21:00', endTime: '23:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [1], ends: { kind: 'never' } }, cancelledDates: ['2027-01-19', '2027-02-16', '2027-03-16', '2027-04-20', '2027-05-18', '2027-06-15'], free: false, ages: 'See event page', organizerId: 'la-da-poetry-lounge', ticketUrl: 'https://dapoetrylounge.com/events/open-mic-night', note: 'Every Tuesday except the 3rd Tuesday of the month, which is a poetry slam. Anyone can read or just listen. Suggested donation at the door.' }),
  ev({ id: 'la-melrose-trading-post', title: 'Melrose Trading Post', category: 'flea_market', genres: [], venueId: 'la-v-fairfax-hs', start: '2026-12-27', startTime: '10:00', endTime: '17:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [6], ends: { kind: 'never' } }, free: false, price: 'Tickets required', ages: 'All ages', organizerId: 'la-melrose-trading-post', ticketUrl: 'https://melrosetradingpost.org', note: 'Every Sunday: 250+ local makers, vintage, art and live music. Tickets support free arts education for LA students.' }),
  ev({ id: 'la-brass-monkey-karaoke', title: 'Karaoke Every Night at Cafe Brass Monkey', category: 'karaoke', genres: [], venueId: 'la-v-brass-monkey', start: '2026-12-22', startTime: '20:00', endTime: '02:00', recurrence: { freq: 'daily', interval: 1, ends: { kind: 'never' } }, free: false, ages: 'See event page', organizerId: 'la-brass-monkey', ticketUrl: 'https://www.cafebrassmonkey.com', note: 'Karaoke runs until 2 AM every night. It starts at 5 PM Wednesday to Sunday, 6 PM on Tuesday and 8 PM on Monday.' }),
  ev({ id: 'la-westside-westies', title: 'Free West Coast Swing Lesson + Social Dance', category: 'dance_class', genres: [], venueId: 'la-v-third-st-promenade', start: '2026-12-22', startTime: '19:30', endTime: '22:30', recurrence: { freq: 'weekly', interval: 1, weekdays: [1], ends: { kind: 'never' } }, free: true, ages: 'See event page', organizerId: 'la-westside-westies', ticketUrl: 'https://www.meetup.com/westside-westies/', note: 'Every Tuesday. Meet outside on the Promenade at 7:15 PM; free beginner lesson 7:30–8:30, then social dancing to a DJ until 10:30. No partner needed. Lessons build through the month, so the first Tuesday is best for beginners.' }),
  ev({ id: 'la-naam-beach-yoga', title: 'Free Beach View Yoga in Palisades Park', category: 'yoga', extraTypes: ['wellness'], genres: [], venueId: 'la-v-palisades-park', start: '2026-12-27', startTime: '09:00', endTime: '10:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [6], ends: { kind: 'never' } }, free: true, ages: 'All ages', organizerId: 'la-giving-naam', ticketUrl: 'https://givingnaam-wellness.teachable.com/courses/1389050', note: 'Free, donations welcome. Also Wednesdays 12–1 PM and Fridays 2–3 PM at the same spot.' }),
  ev({ id: 'la-larc-monday-run', title: 'LA Running Club Monday Run', category: 'group_run', genres: [], venueId: 'la-v-playa-vista-elementary', start: '2026-12-28', startTime: '18:45', endTime: '20:00', recurrence: { freq: 'weekly', interval: 1, weekdays: [0], ends: { kind: 'never' } }, free: true, ages: 'See event page', organizerId: 'la-running-club', ticketUrl: 'https://runsignup.com/MemberOrg/LosAngelesRunningClub/Page/Schedule', note: 'Run or walk 3 or 5 miles. Plenty of free parking. Visitors are welcome; check the club schedule before you go.' }),
  ev({ id: 'la-floridita-salsa-1228', title: 'Monday Night Salsa: Orquesta Son Mayor', category: 'dance_class', extraTypes: ['concert'], genres: ['Latin'], venueId: 'la-v-el-floridita', start: '2026-12-28', startTime: '20:30', free: false, price: 'No cover with a dinner reservation', ages: 'See event page', organizerId: 'la-el-floridita', ticketUrl: 'https://www.elfloridita.com', note: 'Dance lesson with DJ Charlie Antillon at 8:30 PM, then Orquesta Son Mayor at 9:30 PM. The last Monday salsa night of 2026.' }),
  ev({ id: 'la-regen-landers-opening', title: 'Brandon D. Landers: WIT A SIDE OF GREENS – Opening Reception', category: 'art', genres: [], venueId: 'la-v-regen-projects', start: '2027-01-09', startTime: '18:00', endTime: '20:00', free: true, ages: 'All ages', organizerId: 'la-regen-projects', ticketUrl: 'https://www.regenprojects.com/exhibitions/brandon-d-landers', note: 'The exhibition runs Jan 9 – Feb 28, 2027.' }),
];

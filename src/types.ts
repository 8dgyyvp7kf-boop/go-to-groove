// Shared types for Go to Groove.

/** A calendar day in local time, written YYYY-MM-DD. */
export type DateStr = string;

export type Category =
  | 'concert'
  | 'workout'
  | 'art'
  | 'community'
  | 'comedy'
  | 'theater'
  | 'food'
  | 'talk'
  | 'art_event'
  | 'fashion'
  | 'sports'
  | 'farmers_market'
  | 'literature'
  | 'automotive'
  | 'dance'
  | 'dance_class'
  | 'cooking_class'
  | 'singles'
  | 'yoga'
  | 'pilates'
  | 'group_run'
  | 'mental_wellness'
  | 'wellness'
  | 'sound_bath'
  | 'poetry'
  | 'karaoke'
  | 'happy_hour'
  | 'trivia'
  | 'open_mic'
  | 'game_night'
  | 'drag'
  | 'flea_market'
  | 'movie'
  | 'art_walk'
  | 'museum_free_day'
  | 'library'
  | 'art_talk'
  | 'art_class'
  | 'book_signing'
  | 'studio_visit'
  | 'art_instruction'
  | 'seminar'
  | 'spin'
  | 'barre'
  | 'boxing'
  | 'hot_yoga';

export type Plan = 'going' | 'interested';
export type Reminder = 'off' | '1d' | '3h' | '1h';
export type Freq = 'daily' | 'weekly' | 'yearly';

export type RecurrenceEnd =
  | { kind: 'never' }
  | { kind: 'date'; date: DateStr }
  | { kind: 'count'; count: number };

export interface Recurrence {
  freq: Freq;
  /** Every N days, weeks or years. */
  interval: number;
  /** Weekly only: 0 = Monday … 6 = Sunday. */
  weekdays?: number[];
  /** Daily only: leave out Saturdays and Sundays. */
  skipWeekends?: boolean;
  ends: RecurrenceEnd;
}

export interface Venue {
  id: string;
  name: string;
  type: string;
  address: string;
  /** Real position. Sample venues have none. */
  lat?: number;
  lng?: number;
  /** Miles east (dx) and north (dy) of the person's location. Worked out from lat/lng for real venues. */
  dx: number;
  dy: number;
  organizerId?: string | null;
}

/** Where the person is searching from. */
export interface Place {
  lat: number;
  lng: number;
  label: string;
}

/** One listing. With a recurrence it stands for a whole series of dates. */
export interface EventSeries {
  id: string;
  title: string;
  category: Category;
  /** Music genre tags. */
  genres: string[];
  /** More event types this event also fits, beyond its main category. */
  extraTypes?: Category[];
  /** Venue types to tag the event with, beyond the venue's own type (e.g. "Rooftop bar"). */
  venueTags?: string[];
  venueId: string;
  start: DateStr;
  /** 24-hour HH:MM. */
  startTime: string;
  endTime?: string;
  recurrence?: Recurrence;
  /** For "Several dates" listings. */
  extraDates?: DateStr[];
  /** Dates of a series that the organizer cancelled. */
  cancelledDates?: DateStr[];
  free: boolean;
  price?: string;
  ages: string;
  ticketUrl?: string;
  description: string;
  organizerId: string;
  /** Name of the venue, artist or promoter who listed it, for search. */
  organizerName?: string;
  status: 'live' | 'draft' | 'imported';
  /** 'organizer', or where an imported listing came from, such as 'ticketmaster'. */
  source?: string;
  imageUrl?: string;
  /** 'private': kept out of search and the map; opened with its link and a password. Public when missing. */
  visibility?: 'public' | 'private';
}

export interface Organizer {
  id: string;
  name: string;
  role: string;
  website?: string;
  /** Logo or photo shown with the organizer's listings. */
  logoUrl?: string;
  verified: boolean;
}

export interface FriendRequest {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  avatarUrl?: string;
}

/** Someone found by the friend search. `instagram` is set only when that's what they were found by. */
export interface PersonFound extends FriendRequest {
  instagram?: string;
}

/** A friend inviting this person to one date of an event. */
export interface Invite {
  id: string;
  /** The occurrence key (event id @ date). */
  key: string;
  from: FriendRequest;
  seen: boolean;
}

/** One date of a listing: what people search, save and go to. */
export interface Occurrence {
  key: string;
  series: EventSeries;
  venue: Venue;
  date: DateStr;
  miles: number;
}

export interface Friend {
  id: string;
  name: string;
  initials: string;
  color: string;
  avatarUrl?: string;
  likes: string[];
  plans: Record<string, Plan>;
}

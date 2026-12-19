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
  | 'talk';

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
  /** Sample data only: miles east (dx) and north (dy) of the person's location. */
  dx: number;
  dy: number;
}

/** One listing. With a recurrence it stands for a whole series of dates. */
export interface EventSeries {
  id: string;
  title: string;
  category: Category;
  /** Up to 3, for concerts. */
  genres: string[];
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
  status: 'live' | 'draft' | 'imported';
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
  likes: string[];
  plans: Record<string, Plan>;
}

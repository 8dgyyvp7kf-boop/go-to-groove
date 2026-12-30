import type { Category } from '../types';

/**
 * PLACEHOLDER genre list. The owner is supplying the final list:
 * replace these and every screen picks the new ones up.
 * Searchers may choose any number; organizers choose up to MAX_ORGANIZER_GENRES.
 */
export const GENRES = [
  'Rock', 'Pop', 'Hip-Hop', 'R&B', 'Jazz', 'Blues', 'Country', 'Folk', 'House',
  'Techno', 'Classical', 'Metal', 'Punk', 'Indie', 'Reggae', 'Latin', 'Soul & Funk', 'Gospel', 'World',
  'EDM', 'DJ',
];

/** An event can carry this many type tags: music genres, art and event types together. */
export const MAX_TYPE_TAGS = 5;
/** ...and this many venue-type tags. */
export const MAX_VENUE_TAGS = 3;
/** Kept for older code: music genres count toward the type-tag limit. */
export const MAX_ORGANIZER_GENRES = MAX_TYPE_TAGS;

export const VENUE_TYPES = [
  'Concert hall', 'Dance club', 'Bar & lounge', 'Gallery', 'Museum', 'Theater', 'Outdoor & park',
  'Fitness studio', 'Gym', 'Spa', 'Sauna', 'Community center', 'Café', 'Arena & stadium', 'Library',
  'Rooftop bar', 'Pool bar', 'Hiking trail', 'Public beach', 'Parking lot', 'Retail store', 'Private residence',
];

export interface CategoryInfo {
  id: Category;
  /** Chip label on Discover and Filters. */
  plural: string;
  /** Label on an event card. */
  single: string;
  /** Text colour and background of the event's tag; also its map pin. */
  color: string;
  bg: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'concert', plural: 'Concerts', single: 'Concert', color: '#A63A08', bg: '#FCE9DE' },
  { id: 'fashion', plural: 'Fashion events', single: 'Fashion event', color: '#A3195B', bg: '#FCE4EF' },
  { id: 'art', plural: 'Gallery openings', single: 'Gallery opening', color: '#7A2FB0', bg: '#F0E4F8' },
  { id: 'sports', plural: 'Sporting events', single: 'Sporting event', color: '#0B6B73', bg: '#DDF2F3' },
  { id: 'farmers_market', plural: 'Farmers markets', single: 'Farmers market', color: '#3F6B12', bg: '#E6F2D8' },
  { id: 'flea_market', plural: 'Flea markets', single: 'Flea market', color: '#6B5A2E', bg: '#F1EBDB' },
  { id: 'art_event', plural: 'Art events', single: 'Art event', color: '#5B3FB8', bg: '#E9E5FA' },
  { id: 'art_walk', plural: 'Art walks', single: 'Art walk', color: '#6D3FA0', bg: '#EEE4F8' },
  { id: 'studio_visit', plural: 'Studio visits', single: 'Studio visit', color: '#5A3E9C', bg: '#ECE6F7' },
  { id: 'art_instruction', plural: 'Art instruction', single: 'Art instruction', color: '#6E3F87', bg: '#F0E5F5' },
  { id: 'art_talk', plural: 'Art talks', single: 'Art talk', color: '#4E3A8C', bg: '#E7E2F6' },
  { id: 'art_class', plural: 'Art classes', single: 'Art class', color: '#7A3E8E', bg: '#F2E4F6' },
  { id: 'museum_free_day', plural: 'Museum free days', single: 'Museum free day', color: '#2F5E6E', bg: '#E0EEF1' },
  { id: 'literature', plural: 'Literature', single: 'Literature', color: '#6B4A2B', bg: '#F3EADF' },
  { id: 'library', plural: 'Library events', single: 'Library event', color: '#4D5B2A', bg: '#ECF0DE' },
  { id: 'poetry', plural: 'Poetry readings', single: 'Poetry reading', color: '#5E3A6E', bg: '#F1E6F5' },
  { id: 'book_signing', plural: 'Book signings', single: 'Book signing', color: '#7A4A1E', bg: '#F6EADC' },
  { id: 'automotive', plural: 'Automotive', single: 'Automotive', color: '#9C2A1E', bg: '#FAE3E0' },
  { id: 'workout', plural: 'Fitness classes', single: 'Fitness class', color: '#1558B0', bg: '#E1ECFA' },
  { id: 'yoga', plural: 'Yoga', single: 'Yoga', color: '#2D6A4F', bg: '#E2F2EA' },
  { id: 'pilates', plural: 'Pilates', single: 'Pilates', color: '#7A4B12', bg: '#F8EBDA' },
  { id: 'spin', plural: 'Spin classes', single: 'Spin class', color: '#B0361A', bg: '#FBE6DF' },
  { id: 'hot_yoga', plural: 'Hot yoga', single: 'Hot yoga', color: '#C0392B', bg: '#FBE3E0' },
  { id: 'barre', plural: 'Barre', single: 'Barre', color: '#A23B72', bg: '#F7E3EE' },
  { id: 'boxing', plural: 'Boxing', single: 'Boxing', color: '#3B3B4F', bg: '#E6E6EE' },
  { id: 'group_run', plural: 'Group runs', single: 'Group run', color: '#0E6A8C', bg: '#DDF0F7' },
  { id: 'dance_class', plural: 'Dance classes', single: 'Dance class', color: '#9C1F5E', bg: '#FBE4EF' },
  { id: 'dance', plural: 'Dance', single: 'Dance', color: '#B3166F', bg: '#FBE2F1' },
  { id: 'wellness', plural: 'Wellness', single: 'Wellness', color: '#3F7A3A', bg: '#E6F3E3' },
  { id: 'mental_wellness', plural: 'Mental wellness', single: 'Mental wellness', color: '#4A55A2', bg: '#E7E9F8' },
  { id: 'sound_bath', plural: 'Sound baths', single: 'Sound bath', color: '#6247AA', bg: '#ECE6F8' },
  { id: 'singles', plural: 'Singles events', single: 'Singles event', color: '#C0265A', bg: '#FDE4EC' },
  { id: 'karaoke', plural: 'Karaoke', single: 'Karaoke', color: '#8A3FB3', bg: '#F2E5FA' },
  { id: 'happy_hour', plural: 'Happy hours', single: 'Happy hour', color: '#9C5A00', bg: '#FCEFD4' },
  { id: 'trivia', plural: 'Trivia', single: 'Trivia', color: '#1F5F8B', bg: '#E0EEF7' },
  { id: 'game_night', plural: 'Bingo & game nights', single: 'Bingo & game night', color: '#7B5A00', bg: '#FAF0D2' },
  { id: 'open_mic', plural: 'Open mics', single: 'Open mic', color: '#A23B1C', bg: '#FCE6DE' },
  { id: 'drag', plural: 'Drag shows', single: 'Drag show', color: '#B0127A', bg: '#FCE1F3' },
  { id: 'movie', plural: 'Movie screenings', single: 'Movie screening', color: '#33415C', bg: '#E3E7EF' },
  { id: 'community', plural: 'Community events', single: 'Community', color: '#1E6E3E', bg: '#DFF2E6' },
  { id: 'comedy', plural: 'Comedy', single: 'Comedy', color: '#8A5A00', bg: '#FBF0D4' },
  { id: 'theater', plural: 'Theater', single: 'Theater', color: '#9B1C4B', bg: '#FBE3EC' },
  { id: 'food', plural: 'Food & drink', single: 'Food & drink', color: '#4F5B0F', bg: '#EEF1D6' },
  { id: 'cooking_class', plural: 'Cooking classes', single: 'Cooking class', color: '#9A4A0C', bg: '#FBEBDC' },
  { id: 'talk', plural: 'Talks & workshops', single: 'Talk & workshop', color: '#3D4A5C', bg: '#E5E9EF' },
  { id: 'seminar', plural: 'Seminars', single: 'Seminar', color: '#2F4B6E', bg: '#E2E9F3' },
];

export const categoryInfo = (id: Category): CategoryInfo => CATEGORIES.find((c) => c.id === id)!;

/** The four quick chips on Discover, after "All". */
export const DISCOVER_CHIPS: Category[] = ['concert', 'workout', 'art', 'community'];

/** Searching for one of these types also finds the types listed with it: "Art events" includes art walks, studio visits and art instruction; "Fitness classes" includes yoga, Pilates, spin, barre and boxing; "Yoga" includes hot yoga. */
export const CATEGORY_INCLUDES: Partial<Record<Category, Category[]>> = {
  art_event: ['art_walk', 'studio_visit', 'art_instruction'],
  workout: ['yoga', 'hot_yoga', 'pilates', 'spin', 'barre', 'boxing'],
  yoga: ['hot_yoga'],
};

/** The chosen types plus the types each one includes. */
export const expandCategories = (chosen: Category[]): Category[] => [...new Set(chosen.flatMap((c) => [c, ...(CATEGORY_INCLUDES[c] ?? [])]))];

/** Event types shown together under "Fitness & wellness", right after music. */
export const FITNESS_CATEGORIES: Category[] = ['workout', 'yoga', 'hot_yoga', 'pilates', 'spin', 'barre', 'boxing', 'group_run', 'dance_class', 'wellness', 'mental_wellness', 'sound_bath'];

/** Event types shown under "Art" when tagging an event; the rest (not art, not fitness) are under "Event type". */
export const ART_CATEGORIES: Category[] = ['art', 'art_event', 'art_talk', 'art_class', 'art_instruction', 'art_walk', 'studio_visit', 'museum_free_day', 'fashion', 'theater', 'dance', 'literature', 'poetry', 'book_signing'];

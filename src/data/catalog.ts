import type { Category } from '../types';

/**
 * PLACEHOLDER genre list. The owner is supplying the final list:
 * replace these and every screen picks the new ones up.
 * Searchers may choose any number; organizers choose up to MAX_ORGANIZER_GENRES.
 */
export const GENRES = [
  'Rock', 'Pop', 'Hip-Hop', 'R&B', 'Jazz', 'Blues', 'Country', 'Folk', 'Electronic', 'House',
  'Techno', 'Classical', 'Metal', 'Punk', 'Indie', 'Reggae', 'Latin', 'Soul & Funk', 'Gospel', 'World',
];

export const MAX_ORGANIZER_GENRES = 3;

export const VENUE_TYPES = [
  'Concert hall', 'Club', 'Bar & lounge', 'Gallery', 'Museum', 'Theater', 'Outdoor & park',
  'Fitness studio', 'Community center', 'Café', 'Arena & stadium', 'Library',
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
  { id: 'workout', plural: 'Workout classes', single: 'Workout', color: '#1558B0', bg: '#E1ECFA' },
  { id: 'art', plural: 'Art openings', single: 'Art opening', color: '#7A2FB0', bg: '#F0E4F8' },
  { id: 'community', plural: 'Community events', single: 'Community', color: '#1E6E3E', bg: '#DFF2E6' },
  { id: 'comedy', plural: 'Comedy', single: 'Comedy', color: '#8A5A00', bg: '#FBF0D4' },
  { id: 'theater', plural: 'Theater & dance', single: 'Theater & dance', color: '#9B1C4B', bg: '#FBE3EC' },
  { id: 'food', plural: 'Food & markets', single: 'Food & market', color: '#4F5B0F', bg: '#EEF1D6' },
  { id: 'talk', plural: 'Talks & workshops', single: 'Talk & workshop', color: '#3D4A5C', bg: '#E5E9EF' },
];

export const categoryInfo = (id: Category): CategoryInfo => CATEGORIES.find((c) => c.id === id)!;

/** The four quick chips on Discover, after "All". */
export const DISCOVER_CHIPS: Category[] = ['concert', 'workout', 'art', 'community'];

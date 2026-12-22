-- Tags on each event: music genres (genres), more event types (extra_types) and venue types (venue_tags),
-- at most 3 in all. The main category stays in events.category.
alter table public.events add column extra_types text[] not null default '{}';
alter table public.events add column venue_tags text[] not null default '{}';

alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour'
]::text[]);
-- Venue tags are short labels; the whole list stays small.
alter table public.events add constraint events_venue_tags_short check (char_length(array_to_string(venue_tags, '|')) <= 130);
alter table public.events add constraint events_at_most_3_tags check (
  cardinality(genres) + cardinality(extra_types) + cardinality(venue_tags) <= 3
);

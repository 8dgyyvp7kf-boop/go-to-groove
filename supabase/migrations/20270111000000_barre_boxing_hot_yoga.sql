-- Barre, boxing and hot yoga classes.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar', 'spin', 'barre', 'boxing', 'hot_yoga'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar', 'spin', 'barre', 'boxing', 'hot_yoga'
]::text[]);

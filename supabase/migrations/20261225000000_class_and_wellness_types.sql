-- More event types: classes (dance, cooking), yoga, Pilates, group runs, wellness, mental wellness,
-- sound baths, singles events, poetry readings, karaoke and happy hours.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour'
));

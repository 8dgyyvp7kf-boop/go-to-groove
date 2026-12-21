-- More event types: fashion, sports, farmers markets, art events, literature, automotive and dance.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance'
));

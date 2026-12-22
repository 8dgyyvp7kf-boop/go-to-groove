-- Organizers tag each event with up to 5 types (music, art and event types together)
-- and up to 3 venue types, instead of 3 tags in all.
alter table public.events drop constraint if exists events_genres_check;
alter table public.events drop constraint if exists events_at_most_3_tags;
alter table public.events add constraint events_at_most_5_types check (cardinality(genres) + cardinality(extra_types) <= 5);
alter table public.events add constraint events_at_most_3_venue_tags check (cardinality(venue_tags) <= 3);

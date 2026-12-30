-- Go to Groove: complete database setup. Paste all of this into Supabase → SQL Editor → New query, then click Run. Run it once, on a new project only.
-- Generated from supabase/migrations/ (in order).

-- ===== supabase/migrations/20261219000000_init.sql =====
-- Go to Groove: the first database schema.
--
-- People: profiles, friendships, plans (going / interested), blocks.
-- Organizers: organizers, venues, events (one row per listing; repeating listings are expanded into dates by the app).
-- Safety: reports, blocks.
-- Every table has row level security. The app talks to the database with the public anon key, so these
-- policies are what keep one person's data away from another.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_.]{3,30}$'),
  display_name text check (char_length(display_name) <= 60),
  color text not null default '#3E5BA9' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  genres text[] not null default '{}',
  types text[] not null default '{}',
  -- Who can see this person's saved events: only them, or their friends. Never the public.
  sharing text not null default 'friends' check (sharing in ('private', 'friends')),
  created_at timestamptz not null default now()
);

create table public.friendships (
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create index friendships_addressee on public.friendships (addressee);

-- ---------------------------------------------------------------------------
-- Organizers, venues and events
-- ---------------------------------------------------------------------------

create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  role text not null default 'venue',
  website text,
  -- How the organizer asked to be verified ('email', 'phone' or 'social'), and anything they told the team.
  verification_method text check (verification_method in ('email', 'phone', 'social')),
  verification_note text check (char_length(verification_note) <= 500),
  -- Set by the Go to Groove team after checking the organizer is who they say. Members can't change it.
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
create index organizers_owner on public.organizers (owner);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid references public.organizers (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  type text not null,
  address text not null default '',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  -- Where the venue came from: 'organizer', or an import such as 'ticketmaster'.
  source text not null default 'organizer',
  external_id text,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);
create index venues_lat_lng on public.venues (lat, lng);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid references public.organizers (id) on delete cascade,
  venue_id uuid not null references public.venues (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  category text not null check (category in ('concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk')),
  -- Organizers pick up to 3 genres.
  genres text[] not null default '{}' check (cardinality(genres) <= 3),
  start_date date not null,
  start_time text not null check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  -- {freq: daily|weekly|yearly, interval, weekdays?, skipWeekends?, ends: {kind: never|date|count, ...}}
  recurrence jsonb,
  extra_dates date[] not null default '{}',
  cancelled_dates date[] not null default '{}',
  -- The last date the listing can happen, worked out by the app when it saves. Null means it never ends.
  last_date date,
  free boolean not null default false,
  price text check (char_length(price) <= 60),
  ages text not null default 'All ages',
  ticket_url text check (ticket_url is null or ticket_url ~ '^https?://'),
  image_url text check (image_url is null or image_url ~ '^https://'),
  description text not null default '' check (char_length(description) <= 5000),
  status text not null default 'live' check (status in ('live', 'draft', 'imported')),
  source text not null default 'organizer',
  external_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);
create index events_venue on public.events (venue_id);
create index events_organizer on public.events (organizer_id);
create index events_dates on public.events (status, start_date, last_date);

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Plans: one row per person per event date
-- ---------------------------------------------------------------------------

create table public.plans (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  date date not null,
  plan text not null check (plan in ('going', 'interested')),
  reminder text not null default '3h' check (reminder in ('off', '1d', '3h', '1h')),
  -- Hidden from friends even when the person shares their list.
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id, date)
);
create index plans_event on public.plans (event_id, date);

-- ---------------------------------------------------------------------------
-- Safety
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  profile_id uuid references public.profiles (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now()
);
-- A report stays on file after what it was about is deleted, so the event or profile may be null later.

create table public.blocks (
  blocker uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_profile uuid references public.profiles (id) on delete cascade,
  blocked_organizer uuid references public.organizers (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((blocked_profile is null) <> (blocked_organizer is null))
);
create unique index blocks_profile on public.blocks (blocker, blocked_profile) where blocked_profile is not null;
create unique index blocks_organizer on public.blocks (blocker, blocked_organizer) where blocked_organizer is not null;

-- Areas whose imported events were refreshed recently. Only the server reads and writes it.
create table public.import_cells (
  cell text primary key,
  imported_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helpers (security definer so policies can look across tables without recursion)
-- ---------------------------------------------------------------------------

create function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from blocks k
    where (k.blocker = a and k.blocked_profile = b) or (k.blocker = b and k.blocked_profile = a)
  );
$$;

-- Friends, people with a request between them, and the person themself can see a profile.
create function public.can_see_profile(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select target = auth.uid() or exists (
    select 1 from friendships f
    where (f.requester = auth.uid() and f.addressee = target) or (f.requester = target and f.addressee = auth.uid())
  );
$$;

create function public.can_see_plans(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or (
    exists (select 1 from profiles p where p.id = owner and p.sharing = 'friends')
    and public.are_friends(auth.uid(), owner)
  );
$$;

create function public.owns_organizer(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organizers o where o.id = org and o.owner = auth.uid());
$$;

-- A new sign-in gets a profile with a made-up handle the person can change.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, handle) values (new.id, 'groover_' || right(replace(new.id::text, '-', ''), 12));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.organizers enable row level security;
alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.plans enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.import_cells enable row level security;

create policy "see own, friends and requests" on public.profiles for select to authenticated using (public.can_see_profile(id));
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "see own friendships" on public.friendships for select to authenticated
  using (requester = auth.uid() or addressee = auth.uid());
create policy "send requests" on public.friendships for insert to authenticated
  with check (requester = auth.uid() and status = 'pending' and not public.is_blocked(requester, addressee));
create policy "accept requests sent to me" on public.friendships for update to authenticated
  using (addressee = auth.uid()) with check (addressee = auth.uid());
-- Accepting changes the status only, never who the request is between.
revoke update on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;
create policy "remove either side" on public.friendships for delete to authenticated
  using (requester = auth.uid() or addressee = auth.uid());

create policy "organizers are public" on public.organizers for select using (true);
create policy "create own organizer" on public.organizers for insert to authenticated with check (owner = auth.uid() and verified = false);
create policy "edit own organizer" on public.organizers for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "delete own organizer" on public.organizers for delete to authenticated using (owner = auth.uid());
-- Members may change these columns only; "verified" is for the Go to Groove team.
revoke update on public.organizers from anon, authenticated;
grant update (name, role, website, verification_method, verification_note) on public.organizers to authenticated;

create policy "venues are public" on public.venues for select using (true);
create policy "organizers add venues" on public.venues for insert to authenticated
  with check (source = 'organizer' and external_id is null and public.owns_organizer(organizer_id));
create policy "organizers edit their venues" on public.venues for update to authenticated
  using (public.owns_organizer(organizer_id)) with check (public.owns_organizer(organizer_id) and source = 'organizer');

create policy "live events are public, own events visible" on public.events for select
  using (status = 'live' or public.owns_organizer(organizer_id));
create policy "organizers add events" on public.events for insert to authenticated
  with check (public.owns_organizer(organizer_id) and source = 'organizer' and external_id is null);
create policy "organizers edit their events" on public.events for update to authenticated
  using (public.owns_organizer(organizer_id)) with check (public.owns_organizer(organizer_id));
create policy "organizers delete their events" on public.events for delete to authenticated
  using (public.owns_organizer(organizer_id));

create policy "see own plans and friends' shared plans" on public.plans for select to authenticated
  using (user_id = auth.uid() or (not hidden and public.can_see_plans(user_id)));
create policy "add own plans" on public.plans for insert to authenticated with check (user_id = auth.uid());
create policy "edit own plans" on public.plans for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own plans" on public.plans for delete to authenticated using (user_id = auth.uid());

create policy "file reports" on public.reports for insert to authenticated with check (reporter = auth.uid());

create policy "own blocks" on public.blocks for all to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());

-- import_cells: no policies, so only the service role (the import function) can use it.

-- ---------------------------------------------------------------------------
-- Functions the app calls
-- ---------------------------------------------------------------------------

-- Live listings within `miles` of a point that can have a date between from_date and to_date, nearest first.
-- The app expands repeating listings into dates and applies the finer filters.
create function public.events_near(p_lat double precision, p_lng double precision, p_miles double precision, p_from date, p_to date)
returns table (event jsonb, venue jsonb, miles double precision)
language sql stable security invoker set search_path = public as $$
  with box as (
    select least(p_miles, 100) as r,
           least(p_miles, 100) / 69.0 as dlat,
           least(p_miles, 100) / (69.0 * greatest(cos(radians(p_lat)), 0.01)) as dlng
  ), near as (
    select v.*, 3958.8 * 2 * asin(sqrt(
             power(sin(radians(v.lat - p_lat) / 2), 2)
             + cos(radians(p_lat)) * cos(radians(v.lat)) * power(sin(radians(v.lng - p_lng) / 2), 2)
           )) as dist
    from venues v, box
    where v.lat between p_lat - box.dlat and p_lat + box.dlat
      and v.lng between p_lng - box.dlng and p_lng + box.dlng
  )
  select to_jsonb(e), to_jsonb(n) - 'dist', n.dist
  from near n
  join events e on e.venue_id = n.id
  cross join box
  where n.dist <= box.r
    and e.status = 'live'
    and e.start_date <= p_to
    and (e.last_date is null or e.last_date >= p_from)
    and not exists (select 1 from blocks k where k.blocker = auth.uid() and k.blocked_organizer = e.organizer_id)
  order by n.dist, e.start_date
  limit 3000;
$$;

-- Look up someone by their exact handle to send a friend request. Shows only what a request needs.
create function public.find_profile(p_handle text)
returns table (id uuid, handle text, display_name text, color text)
language sql stable security definer set search_path = public as $$
  select p.id, p.handle, p.display_name, p.color from profiles p
  where p.handle = lower(trim(p_handle)) and auth.uid() is not null and p.id <> auth.uid()
    and not public.is_blocked(auth.uid(), p.id);
$$;

-- Deletes the signed-in person's account and everything that belongs to it. Required by the app stores.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke execute on function public.find_profile(text) from public, anon;
grant execute on function public.find_profile(text) to authenticated;

-- ===== supabase/migrations/20261221000000_claims.sql =====
-- Listings we add for organizers before they join, and the private links they use to take them over.
--
-- The Go to Groove team adds an organizer with no owner, their venues and events (source 'web'), and a claim code.
-- The team sends the organizer a link: <site>/claim/<code>. When they sign in and open it, claim_organizer()
-- makes them the owner, so they can edit and add listings like any organizer.

alter table public.organizers alter column owner drop not null;
alter table public.organizers add column contact_url text;

-- Codes live in their own table: organizers are readable by everyone, codes by nobody but the server.
create table public.organizer_claims (
  organizer_id uuid primary key references public.organizers (id) on delete cascade,
  code text not null unique check (char_length(code) >= 16),
  created_at timestamptz not null default now(),
  claimed_by uuid references public.profiles (id) on delete set null,
  claimed_at timestamptz
);
alter table public.organizer_claims enable row level security;
revoke all on public.organizer_claims from anon, authenticated;

-- What the claim page shows before the person signs in: whose listings these are, and how many.
create function public.claim_preview(p_code text)
returns table (organizer_id uuid, name text, events integer, claimed boolean)
language sql stable security definer set search_path = public as $$
  select o.id, o.name,
         (select count(*)::int from events e where e.organizer_id = o.id),
         c.claimed_at is not null or o.owner is not null
  from organizer_claims c join organizers o on o.id = c.organizer_id
  where c.code = p_code;
$$;

-- Makes the signed-in person the owner of the organizer the code belongs to.
create function public.claim_organizer(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  org uuid;
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sign in to claim these listings.' using errcode = 'insufficient_privilege';
  end if;
  select c.organizer_id into org
  from organizer_claims c join organizers o on o.id = c.organizer_id
  where c.code = p_code and c.claimed_at is null and o.owner is null
  for update;
  if org is null then
    raise exception 'This link has already been used or is not valid.' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from organizers where owner = me) then
    raise exception 'Your account already manages an organizer. Contact us to merge them.' using errcode = 'unique_violation';
  end if;
  -- The link went to the organizer's own public business contact, so opening it counts as verification.
  update organizers set owner = me, verified = true, verification_method = 'email',
         verification_note = 'Claimed with an invitation link' where id = org;
  update venues set source = 'organizer' where organizer_id = org;
  update organizer_claims set claimed_by = me, claimed_at = now() where organizer_id = org;
  return org;
end $$;

revoke execute on function public.claim_preview(text) from public;
revoke execute on function public.claim_organizer(text) from public;
grant execute on function public.claim_preview(text) to anon, authenticated;
grant execute on function public.claim_organizer(text) to authenticated;

-- ===== supabase/migrations/20261222000000_more_event_types.sql =====
-- More event types: fashion, sports, farmers markets, art events, literature, automotive and dance.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance'
));

-- ===== supabase/migrations/20261222000100_event_images.sql =====
-- One main image per event. Organizers upload it to the public 'event-images' bucket, into a folder
-- named after their organizer id; the event keeps the image's public address in events.image_url.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- True when the first folder of a storage path is an organizer the signed-in person owns.
create function public.owns_image_folder(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select public.owns_organizer(f::uuid)
    from (select (storage.foldername(path))[1] as f) x
    where f ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ), false);
$$;
revoke execute on function public.owns_image_folder(text) from public;
grant execute on function public.owns_image_folder(text) to authenticated;

create policy "anyone can see event images" on storage.objects for select
  using (bucket_id = 'event-images');
create policy "organizers upload their event images" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and public.owns_image_folder(name));
create policy "organizers replace their event images" on storage.objects for update to authenticated
  using (bucket_id = 'event-images' and public.owns_image_folder(name))
  with check (bucket_id = 'event-images' and public.owns_image_folder(name));
create policy "organizers delete their event images" on storage.objects for delete to authenticated
  using (bucket_id = 'event-images' and public.owns_image_folder(name));

-- ===== supabase/migrations/20261223000000_api_grants.sql =====
-- Newer Supabase projects no longer give the API roles access to new tables and functions by default.
-- Restore the access this app was built and tested with (row level security still decides which rows),
-- then re-apply the narrower rules from earlier migrations.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select, update on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select, update on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- From 20261219000000_init.sql
revoke update on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;
revoke update on public.organizers from anon, authenticated;
grant update (name, role, website, verification_method, verification_note) on public.organizers to authenticated;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke execute on function public.find_profile(text) from public, anon;
grant execute on function public.find_profile(text) to authenticated;

-- From 20261221000000_claims.sql
revoke all on public.organizer_claims from anon, authenticated;
revoke execute on function public.claim_preview(text) from public;
revoke execute on function public.claim_organizer(text) from public, anon;
grant execute on function public.claim_preview(text) to anon, authenticated;
grant execute on function public.claim_organizer(text) to authenticated;

-- From 20261222000100_event_images.sql
revoke execute on function public.owns_image_folder(text) from public, anon;
grant execute on function public.owns_image_folder(text) to authenticated;

-- ===== supabase/migrations/20261224000000_profile_pictures.sql =====
-- Profile pictures for people, and a logo or photo for organizers.
-- Pictures go in the public 'profile-pictures' bucket:
--   people/<user id>/<file>.jpg        uploaded by that person
--   organizers/<organizer id>/<file>.jpg  uploaded by that organizer's owner

alter table public.profiles add column avatar_url text
  check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500));
alter table public.organizers add column logo_url text
  check (logo_url is null or (logo_url ~ '^https://' and char_length(logo_url) <= 500));

-- Organizers may only change some columns; the logo is one of them.
grant update (logo_url) on public.organizers to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-pictures', 'profile-pictures', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- True when the signed-in person may write to this storage path.
create function public.owns_picture_folder(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select case (storage.foldername(path))[1]
    when 'people' then auth.uid() is not null and (storage.foldername(path))[2] = auth.uid()::text
    when 'organizers' then coalesce((
      select public.owns_organizer(f::uuid)
      from (select (storage.foldername(path))[2] as f) x
      where f ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ), false)
    else false
  end;
$$;
revoke execute on function public.owns_picture_folder(text) from public, anon;
grant execute on function public.owns_picture_folder(text) to authenticated;

create policy "anyone can see profile pictures" on storage.objects for select
  using (bucket_id = 'profile-pictures');
create policy "people upload their own pictures" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));
create policy "people replace their own pictures" on storage.objects for update to authenticated
  using (bucket_id = 'profile-pictures' and public.owns_picture_folder(name))
  with check (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));
create policy "people delete their own pictures" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));

-- Friend search shows the picture too. The return type changes, so the function is recreated.
drop function public.find_profile(text);
create function public.find_profile(p_handle text)
returns table (id uuid, handle text, display_name text, color text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.handle, p.display_name, p.color, p.avatar_url from profiles p
  where p.handle = lower(trim(p_handle)) and auth.uid() is not null and p.id <> auth.uid()
    and not public.is_blocked(auth.uid(), p.id);
$$;
revoke execute on function public.find_profile(text) from public, anon;
grant execute on function public.find_profile(text) to authenticated;

-- ===== supabase/migrations/20261225000000_class_and_wellness_types.sql =====
-- More event types: classes (dance, cooking), yoga, Pilates, group runs, wellness, mental wellness,
-- sound baths, singles events, poetry readings, karaoke and happy hours.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour'
));

-- ===== supabase/migrations/20261226000000_event_tags.sql =====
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

-- ===== supabase/migrations/20261227000000_more_social_types.sql =====
-- More event types: trivia, open mics, bingo & game nights, drag shows, flea markets, movie screenings,
-- art walks, museum free days and library events.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library'
]::text[]);

-- ===== supabase/migrations/20261228000000_tag_limits.sql =====
-- Organizers tag each event with up to 5 types (music, art and event types together)
-- and up to 3 venue types, instead of 3 tags in all.
alter table public.events drop constraint if exists events_genres_check;
alter table public.events drop constraint if exists events_at_most_3_tags;
alter table public.events add constraint events_at_most_5_types check (cardinality(genres) + cardinality(extra_types) <= 5);
alter table public.events add constraint events_at_most_3_venue_tags check (cardinality(venue_tags) <= 3);

-- ===== supabase/migrations/20261229000000_art_talk_and_class.sql =====
-- Art talks (artist and curator talks, panels) and art classes (painting, drawing, ceramics and the like).
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class'
]::text[]);

-- ===== supabase/migrations/20261230000000_event_invites.sql =====
-- Invites: a person invites their friends on Go to Groove to one date of an event.
-- Only friends can be invited, never someone either side has blocked. The person invited
-- sees it in their Friends tab; either side can delete it.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  date date not null,
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (sender, recipient, event_id, date),
  check (sender <> recipient)
);
create index invites_recipient on public.invites (recipient, created_at desc);

alter table public.invites enable row level security;

create policy "see invites I sent or got" on public.invites for select to authenticated
  using (sender = auth.uid() or recipient = auth.uid());
create policy "invite my friends" on public.invites for insert to authenticated
  with check (
    sender = auth.uid()
    and public.are_friends(sender, recipient)
    and not public.is_blocked(sender, recipient)
  );
create policy "mark invites to me seen" on public.invites for update to authenticated
  using (recipient = auth.uid()) with check (recipient = auth.uid());
create policy "delete invites I sent or got" on public.invites for delete to authenticated
  using (sender = auth.uid() or recipient = auth.uid());

revoke all on public.invites from anon;
revoke update on public.invites from authenticated;
grant select, insert, delete on public.invites to authenticated;
grant update (seen) on public.invites to authenticated;

-- ===== supabase/migrations/20261231000000_claim_requests.sql =====
-- Claim requests: a venue, artist or promoter asks to take over listings we added for them.
-- Anyone signed in can ask, once per organizer, while the organizer has no owner yet. The Go to Groove team
-- checks the request and, if it's genuine, sends the private claim link (organizer_claims) to the email given.
create table public.claim_requests (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  role text not null check (role in ('venue', 'artist', 'promoter')),
  email text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  phone text check (char_length(phone) <= 40),
  website text check (char_length(website) <= 300),
  note text not null default '' check (char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  unique (user_id, organizer_id)
);
create index claim_requests_pending on public.claim_requests (created_at) where status = 'pending';

alter table public.claim_requests enable row level security;

create policy "see my claim requests" on public.claim_requests for select to authenticated
  using (user_id = auth.uid());
create policy "ask to claim an unclaimed organizer" on public.claim_requests for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.owner is null)
  );

revoke all on public.claim_requests from anon, authenticated;
grant select, insert on public.claim_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Easy verification
-- 1. Instant: someone signed in with an email at the organizer's own website domain (name@theroxy.com for
--    theroxy.com) takes the listings over at once. Sign-in is by a code sent to that address, so it's proven.
--    Shared sites (ticketing, Meetup, free email) never count.
-- 2. One tap: everyone else sends a request; a Go to Groove admin approves or declines it.
-- ---------------------------------------------------------------------------

create table public.admins (user_id uuid primary key references public.profiles (id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create policy "admins see claim requests" on public.claim_requests for select to authenticated using (public.is_admin());

-- "https://www.theroxy.com/x" -> "theroxy.com"
create function public.site_host(url text) returns text
language sql immutable as $$
  select nullif(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(url, '')), '^[a-z]+://', ''), '[/:?#].*$', ''), '^www\.', ''), '');
$$;

-- Hands an organizer and its listings to a person. Only used by the two functions below.
create function public.take_over_organizer(p_org uuid, p_user uuid, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from organizers where id = p_org and owner is not null) then
    raise exception 'These listings have already been claimed.' using errcode = 'unique_violation';
  end if;
  if exists (select 1 from organizers where owner = p_user) then
    raise exception 'This account already manages an organizer. Contact us to merge them.' using errcode = 'unique_violation';
  end if;
  update organizers set owner = p_user, verified = true, verification_method = 'email', verification_note = p_note where id = p_org;
  update venues set source = 'organizer' where organizer_id = p_org;
  update organizer_claims set claimed_by = p_user, claimed_at = now() where organizer_id = p_org and claimed_at is null;
  update claim_requests set status = 'approved' where organizer_id = p_org and user_id = p_user and status = 'pending';
end $$;

-- Instant claim by email domain. Returns true when the listings were handed over, false when the email doesn't match.
create function public.claim_by_email(p_org uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  mail_domain text;
  host text;
begin
  if me is null then
    raise exception 'Sign in to claim these listings.' using errcode = 'insufficient_privilege';
  end if;
  select lower(split_part(email, '@', 2)) into mail_domain from auth.users where id = me;
  select site_host(website) into host from organizers where id = p_org;
  if mail_domain is null or host is null or position('.' in mail_domain) = 0
     or mail_domain in ('gmail.com', 'googlemail.com', 'yahoo.com', 'icloud.com', 'me.com', 'mac.com', 'hotmail.com',
                        'outlook.com', 'live.com', 'aol.com', 'proton.me', 'protonmail.com', 'axs.com', 'ticketmaster.com',
                        'livenation.com', 'meetup.com', 'eventbrite.com', 'runsignup.com', 'teachable.com', 'instagram.com',
                        'facebook.com', 'linktr.ee', 'squarespace.com', 'wixsite.com', 'gotogroove.com')
     or not (host = mail_domain or host like '%.' || mail_domain) then
    return false;
  end if;
  perform take_over_organizer(p_org, me, 'Claimed with an email at ' || mail_domain);
  return true;
end $$;

-- One-tap review by a Go to Groove admin.
create function public.review_claim_request(p_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  r claim_requests%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only the Go to Groove team can review claims.' using errcode = 'insufficient_privilege';
  end if;
  select * into r from claim_requests where id = p_id and status = 'pending' for update;
  if r.id is null then
    raise exception 'This request was already reviewed.' using errcode = 'no_data_found';
  end if;
  if p_approve then
    perform take_over_organizer(r.organizer_id, r.user_id, 'Approved by Go to Groove: ' || r.email);
  else
    update claim_requests set status = 'declined' where id = p_id;
  end if;
end $$;

revoke execute on function public.take_over_organizer(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.claim_by_email(uuid) from public, anon;
revoke execute on function public.review_claim_request(uuid, boolean) from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.claim_by_email(uuid) to authenticated;
grant execute on function public.review_claim_request(uuid, boolean) to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ===== supabase/migrations/20270101000000_claim_contact_email.sql =====
-- Claiming with nobody to approve it. Besides an email at the organizer's own website domain, the email
-- address the organizer lists publicly (on its website's contact page) also counts: signing in with it means
-- the person got the sign-in code sent to that inbox. The address is kept with the private claim codes and
-- only shown masked ("bo•••@theroxy.com").
alter table public.organizer_claims add column contact_email text check (contact_email like '%@%');

create or replace function public.claim_by_email(p_org uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_email text;
  mail_domain text;
  host text;
begin
  if me is null then
    raise exception 'Sign in to claim these listings.' using errcode = 'insufficient_privilege';
  end if;
  select lower(email) into my_email from auth.users where id = me;
  mail_domain := split_part(my_email, '@', 2);
  -- The organizer's public email, exactly.
  if my_email is not null and exists (select 1 from organizer_claims where organizer_id = p_org and lower(contact_email) = my_email) then
    perform take_over_organizer(p_org, me, 'Claimed by signing in with its public email ' || my_email);
    return true;
  end if;
  -- Any email at the organizer's own website domain.
  select site_host(website) into host from organizers where id = p_org;
  if mail_domain is null or mail_domain = '' or host is null or position('.' in mail_domain) = 0
     or mail_domain in ('gmail.com', 'googlemail.com', 'yahoo.com', 'icloud.com', 'me.com', 'mac.com', 'hotmail.com',
                        'outlook.com', 'live.com', 'aol.com', 'proton.me', 'protonmail.com', 'axs.com', 'ticketmaster.com',
                        'livenation.com', 'meetup.com', 'eventbrite.com', 'runsignup.com', 'teachable.com', 'instagram.com',
                        'facebook.com', 'linktr.ee', 'squarespace.com', 'wixsite.com', 'gotogroove.com')
     or not (host = mail_domain or host like '%.' || mail_domain) then
    return false;
  end if;
  perform take_over_organizer(p_org, me, 'Claimed with an email at ' || mail_domain);
  return true;
end $$;

-- What the claim page shows: the website's domain and the public email, masked, so the person knows which
-- address to sign in with. Never the full address.
create function public.claim_hint(p_org uuid)
returns table (name text, host text, email_hint text, claimed boolean)
language sql stable security definer set search_path = public as $$
  select o.name, site_host(o.website),
         case when c.contact_email is null then null
              else left(split_part(c.contact_email, '@', 1), 2) || '•••@' || split_part(c.contact_email, '@', 2) end,
         o.owner is not null
  from organizers o left join organizer_claims c on c.organizer_id = o.id
  where o.id = p_org;
$$;

revoke execute on function public.claim_by_email(uuid) from public, anon;
grant execute on function public.claim_by_email(uuid) to authenticated;
revoke execute on function public.claim_hint(uuid) from public;
grant execute on function public.claim_hint(uuid) to anon, authenticated;

-- ===== supabase/migrations/20270102000000_open_claims.sql =====
-- Anyone signed in can take over an organizer's listings that nobody has claimed yet, instantly and with
-- nobody to approve it. Signing in with an email at the organizer's own website domain (or its public email)
-- also earns the Verified badge; any other claim works the same, just without the badge.
create function public.claim_listing(p_org uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to claim these listings.' using errcode = 'insufficient_privilege';
  end if;
  if public.claim_by_email(p_org) then
    return 'verified';
  end if;
  perform take_over_organizer(p_org, auth.uid(), 'Claimed on the site');
  update organizers set verified = false, verification_method = null where id = p_org;
  return 'claimed';
end $$;

revoke execute on function public.claim_listing(uuid) from public, anon;
grant execute on function public.claim_listing(uuid) to authenticated;

-- ===== supabase/migrations/20270103000000_book_signing.sql =====
-- Book signings: authors meeting readers and signing books.
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing'
]::text[]);

-- ===== supabase/migrations/20270104000000_private_events.sql =====
-- Private events: kept out of search and the map, and readable only by their organizer
-- or by someone who opens the event's link and enters the password the organizer set.

create extension if not exists pgcrypto with schema extensions;

alter table public.events add column visibility text not null default 'public' check (visibility in ('public', 'private'));

-- Only private, live events can be opened with a password; everyone else sees public live events as before.
drop policy "live events are public, own events visible" on public.events;
create policy "live public events are public, own events visible" on public.events for select
  using ((status = 'live' and visibility = 'public') or public.owns_organizer(organizer_id));

-- Password hashes (bcrypt), readable by nobody but the server.
create table public.event_passwords (
  event_id uuid primary key references public.events (id) on delete cascade,
  hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.event_passwords enable row level security;
revoke all on public.event_passwords from anon, authenticated;

-- Wrong guesses, to slow down anyone trying many passwords.
create table public.event_password_attempts (
  event_id uuid not null references public.events (id) on delete cascade,
  at timestamptz not null default now()
);
create index event_password_attempts_recent on public.event_password_attempts (event_id, at);
alter table public.event_password_attempts enable row level security;
revoke all on public.event_password_attempts from anon, authenticated;

-- The organizer sets or changes the password (at least 4 characters), or clears it with null.
create function public.set_event_password(p_event uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from events e where e.id = p_event and public.owns_organizer(e.organizer_id)) then
    raise exception 'You can only set the password of your own events.' using errcode = 'insufficient_privilege';
  end if;
  if p_password is null then
    delete from event_passwords where event_id = p_event;
    return;
  end if;
  if char_length(p_password) < 4 or char_length(p_password) > 100 then
    raise exception 'Use a password of 4 to 100 characters.' using errcode = 'check_violation';
  end if;
  insert into event_passwords (event_id, hash) values (p_event, crypt(p_password, gen_salt('bf')))
  on conflict (event_id) do update set hash = excluded.hash, updated_at = now();
end $$;

-- Whether the organizer has set a password (the app shows "Password set" without ever reading it).
create function public.event_has_password(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from events e where e.id = p_event and public.owns_organizer(e.organizer_id))
     and exists (select 1 from event_passwords where event_id = p_event);
$$;

-- Opens a private event with its password: returns the event and its venue, or nothing if the password is wrong.
create function public.open_private_event(p_event uuid, p_password text)
returns table (event jsonb, venue jsonb)
language plpgsql security definer set search_path = public, extensions as $$
declare
  ok boolean;
begin
  if (select count(*) from event_password_attempts a where a.event_id = p_event and a.at > now() - interval '15 minutes') >= 10 then
    raise exception 'Too many wrong passwords. Wait 15 minutes and try again.' using errcode = 'check_violation';
  end if;
  select p.hash = crypt(p_password, p.hash) into ok
  from event_passwords p join events e on e.id = p.event_id
  where p.event_id = p_event and e.visibility = 'private' and e.status = 'live';
  if not coalesce(ok, false) then
    if exists (select 1 from events where id = p_event) then
      insert into event_password_attempts (event_id) values (p_event);
    end if;
    return;
  end if;
  return query
    select to_jsonb(e.*), to_jsonb(v.*)
    from events e join venues v on v.id = e.venue_id
    where e.id = p_event;
end $$;

revoke execute on function public.set_event_password(uuid, text) from public, anon;
revoke execute on function public.event_has_password(uuid) from public, anon;
revoke execute on function public.open_private_event(uuid, text) from public;
grant execute on function public.set_event_password(uuid, text) to authenticated;
grant execute on function public.event_has_password(uuid) to authenticated;
grant execute on function public.open_private_event(uuid, text) to anon, authenticated;

-- ===== supabase/migrations/20270105000000_people_search.sql =====
-- Find friends by name, email or Instagram, as well as by username.
-- Safe to run more than once.
--
-- People can turn this off ("Let people find me") and are then found only by their exact username, as before.
-- Nobody's email is ever returned, and each person gets a limited number of searches an hour.

alter table public.profiles add column if not exists discoverable boolean not null default true;
-- What the person typed as their Instagram username. Nothing checks that it's really theirs.
alter table public.profiles add column if not exists instagram text;
alter table public.profiles drop constraint if exists profiles_instagram_check;
alter table public.profiles add constraint profiles_instagram_check
  check (instagram is null or instagram ~ '^[a-z0-9_.]{1,30}$');
create index if not exists profiles_instagram on public.profiles (instagram) where instagram is not null;

-- When each person searched (never what for), to stop anyone collecting members.
create table if not exists public.person_searches (
  searcher uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists person_searches_recent on public.person_searches (searcher, at);
alter table public.person_searches enable row level security;
revoke all on public.person_searches from anon, authenticated;

-- Up to 10 people matching a username, email or Instagram username exactly, or a name by the start of its words.
-- `instagram` is filled in only for people found by it.
create or replace function public.search_people(p_query text)
returns table (id uuid, handle text, display_name text, color text, avatar_url text, instagram text)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  q text := lower(regexp_replace(trim(coalesce(p_query, '')), '\s+', ' ', 'g'));
  tag text;
begin
  if me is null then
    raise exception 'Sign in to find friends.' using errcode = 'insufficient_privilege';
  end if;
  tag := ltrim(q, '@');
  if char_length(tag) < 2 or char_length(q) > 254 then
    return;
  end if;

  -- One search at a time per person, so the limit can't be passed by searching in parallel.
  perform pg_advisory_xact_lock(hashtextextended('search_people:' || me::text, 0));
  delete from person_searches s where s.searcher = me and s.at < now() - interval '1 hour';
  if (select count(*) from person_searches s where s.searcher = me) >= 40 then
    raise exception 'That''s a lot of searches. Wait an hour and try again.' using errcode = 'check_violation';
  end if;
  insert into person_searches (searcher) values (me);

  return query
    select p.id, p.handle, p.display_name, p.color, p.avatar_url,
           case when p.discoverable and p.instagram = tag then p.instagram end
    from profiles p
    where p.id <> me
      and not public.is_blocked(me, p.id)
      and (
        p.handle = tag
        or (p.discoverable and (
          p.instagram = tag
          -- Only addresses their owner has confirmed by signing in.
          or (position('@' in q) > 1 and exists (
            select 1 from auth.users u where u.id = p.id and lower(u.email) = q and u.email_confirmed_at is not null))
          or (left(q, 1) <> '@' and position(' ' || q in ' ' || lower(regexp_replace(p.display_name, '\s+', ' ', 'g'))) > 0)
        ))
      )
    order by (p.handle = tag) desc, (p.discoverable and p.instagram is not distinct from tag) desc, lower(p.display_name), p.handle
    limit 10;
end $$;
revoke execute on function public.search_people(text) from public, anon;
grant execute on function public.search_people(text) to authenticated;

-- ===== supabase/migrations/20270106000000_listing_loader.sql =====
-- Lets the weekly listings update add events on its own, without anyone's password.
-- Safe to run more than once.
--
-- The update signs in with a key made here. The key can do one thing: add or correct listings the Go to Groove
-- team made (source 'web') for organizers nobody has claimed. It can't read or change people, or anything an
-- organizer manages. Only a fingerprint of the key is stored. Making a new key turns the old one off.

create table if not exists public.listing_loader (
  only_row boolean primary key default true check (only_row),
  key_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.listing_loader enable row level security;
revoke all on public.listing_loader from anon, authenticated;

-- Every listing ever added this way, so one that someone deleted is never put back.
create table if not exists public.loaded_listings (
  external_id text primary key,
  first_loaded_at timestamptz not null default now()
);
alter table public.loaded_listings enable row level security;
revoke all on public.loaded_listings from anon, authenticated;
insert into public.loaded_listings (external_id)
  select external_id from public.events where source = 'web' and external_id is not null
  on conflict do nothing;

-- Makes a new key and returns it. Run from the SQL editor only.
create or replace function public.new_listing_key() returns text
language plpgsql security definer set search_path = public as $$
declare
  k text := 'gtg_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into listing_loader (only_row, key_hash) values (true, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
  on conflict (only_row) do update set key_hash = excluded.key_hash, created_at = now();
  return k;
end $$;
revoke execute on function public.new_listing_key() from public, anon, authenticated;

-- p: {"organizers": [...], "venues": [...], "events": [...], "removed": ["event id", ...]}
create or replace function public.load_listings(p_key text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  x jsonb;
  org uuid;
  org_owner uuid;
  ven uuid;
  ev events%rowtype;
  added int := 0;
  updated int := 0;
  skipped int := 0;
  removed int := 0;
begin
  if not exists (select 1 from listing_loader where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')) then
    raise exception 'That key is not valid.' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_array_length(coalesce(p->'events', '[]')) > 2000 then
    raise exception 'Too many listings at once.' using errcode = 'check_violation';
  end if;

  for x in select * from jsonb_array_elements(coalesce(p->'events', '[]')) loop
    -- The organizer, by name. Once somebody has claimed it, its listings are theirs to manage.
    select o.id, o.owner into org, org_owner from organizers o where o.name = x->>'organizer' order by o.created_at limit 1;
    if org is not null and org_owner is not null then
      skipped := skipped + 1;
      continue;
    end if;

    select * into ev from events e where e.external_id = x->>'id' and e.source <> 'ticketmaster' limit 1;
    if ev.id is null and exists (select 1 from loaded_listings l where l.external_id = x->>'id') then
      skipped := skipped + 1;
      continue;
    end if;
    if ev.id is not null and (ev.source <> 'web' or ev.organizer_id is distinct from org) then
      skipped := skipped + 1;
      continue;
    end if;

    if org is null then
      insert into organizers (owner, name, role, website, contact_url)
        select null, o->>'name', o->>'role', o->>'website', o->>'contact_url'
        from jsonb_array_elements(p->'organizers') o where o->>'name' = x->>'organizer' limit 1
        returning id into org;
      if org is null then
        raise exception 'Unknown organizer: %', x->>'organizer' using errcode = 'check_violation';
      end if;
      insert into organizer_claims (organizer_id, code, contact_email)
        select org, replace(gen_random_uuid()::text, '-', ''), o->>'contact_email'
        from jsonb_array_elements(p->'organizers') o where o->>'name' = x->>'organizer' limit 1;
    end if;

    select v.id into ven from venues v where v.external_id = x->>'venue' and v.source <> 'ticketmaster' limit 1;
    if ven is null then
      insert into venues (organizer_id, name, type, address, lat, lng, source, external_id)
        select org, v->>'name', v->>'type', v->>'address', (v->>'lat')::float8, (v->>'lng')::float8, 'web', v->>'id'
        from jsonb_array_elements(p->'venues') v where v->>'id' = x->>'venue' limit 1
        returning id into ven;
      if ven is null then
        raise exception 'Unknown venue: %', x->>'venue' using errcode = 'check_violation';
      end if;
    end if;

    if ev.id is null then
      insert into events (organizer_id, venue_id, title, category, start_date, start_time, free, ages, description, status, source, external_id)
        values (org, ven, x->>'title', x->>'category', (x->>'start_date')::date, x->>'start_time', false, 'All ages', '', 'live', 'web', x->>'id')
        returning * into ev;
      insert into loaded_listings (external_id) values (x->>'id') on conflict do nothing;
      added := added + 1;
    else
      updated := updated + 1;
    end if;
    -- Status is left alone, so a listing taken down by hand stays down.
    update events e set
      venue_id = ven, title = x->>'title', category = x->>'category',
      genres = array(select jsonb_array_elements_text(x->'genres')),
      extra_types = array(select jsonb_array_elements_text(x->'extra_types')),
      venue_tags = array(select jsonb_array_elements_text(x->'venue_tags')),
      start_date = (x->>'start_date')::date, start_time = x->>'start_time', end_time = x->>'end_time',
      recurrence = nullif(x->'recurrence', 'null'::jsonb),
      extra_dates = array(select d::date from jsonb_array_elements_text(x->'extra_dates') d),
      cancelled_dates = array(select d::date from jsonb_array_elements_text(x->'cancelled_dates') d),
      last_date = (x->>'last_date')::date,
      free = (x->>'free')::boolean, price = x->>'price', ages = x->>'ages', ticket_url = x->>'ticket_url', description = x->>'description'
    where e.id = ev.id;
  end loop;

  -- Cancelled or wrong listings: taken off the site, not deleted.
  update events e set status = 'draft'
    from organizers o
    where o.id = e.organizer_id and o.owner is null and e.source = 'web' and e.status = 'live'
      and e.external_id in (select jsonb_array_elements_text(coalesce(p->'removed', '[]')));
  get diagnostics removed = row_count;

  return jsonb_build_object('added', added, 'checked', updated, 'skipped', skipped, 'removed', removed);
end $$;
revoke execute on function public.load_listings(text, jsonb) from public;
grant execute on function public.load_listings(text, jsonb) to anon;

-- ===== supabase/migrations/20270107000000_studio_visit_art_instruction.sql =====
-- Studio visits (artists opening their studios) and art instruction (lessons and demos by artists).
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
]::text[]);

-- 20270108000000_seminar
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar'
]::text[]);

-- 20270109000000_claim_invites
alter table public.organizer_claims add column if not exists invited_at timestamptz;

-- 20270110000000_spin
alter table public.events drop constraint if exists events_category_check;
alter table public.events add constraint events_category_check check (category in (
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar', 'spin'
));
alter table public.events drop constraint if exists events_extra_types_known;
alter table public.events add constraint events_extra_types_known check (extra_types <@ array[
  'concert', 'workout', 'art', 'community', 'comedy', 'theater', 'food', 'talk',
  'art_event', 'fashion', 'sports', 'farmers_market', 'literature', 'automotive', 'dance',
  'dance_class', 'cooking_class', 'singles', 'yoga', 'pilates', 'group_run',
  'mental_wellness', 'wellness', 'sound_bath', 'poetry', 'karaoke', 'happy_hour',
  'trivia', 'open_mic', 'game_night', 'drag', 'flea_market', 'movie',
  'art_walk', 'museum_free_day', 'library', 'art_talk', 'art_class', 'book_signing', 'studio_visit', 'art_instruction'
  , 'seminar', 'spin'
]::text[]);

-- 20270111000000_barre_boxing_hot_yoga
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

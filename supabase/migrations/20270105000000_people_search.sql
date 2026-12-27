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

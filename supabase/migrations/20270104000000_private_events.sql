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

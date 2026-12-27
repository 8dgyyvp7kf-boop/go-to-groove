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

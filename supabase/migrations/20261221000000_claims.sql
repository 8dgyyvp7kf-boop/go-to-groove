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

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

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

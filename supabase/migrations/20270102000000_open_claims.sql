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

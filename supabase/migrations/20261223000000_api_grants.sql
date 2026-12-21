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

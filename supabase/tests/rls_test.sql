-- Checks that people only see what they should. Run with: supabase/tests/run.sh
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com');

create function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u, false);
  execute 'set role authenticated';
end $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;

-- A creates an organizer, a venue (about 0.7 mi from the search point) and a weekly event.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into organizers (id, owner, name) values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'The Blue Room');
insert into venues (id, organizer_id, name, type, lat, lng) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'The Blue Room', 'Bar & lounge', 40.010, -75.000);
insert into events (id, organizer_id, venue_id, title, category, start_date, start_time, recurrence)
  values ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
          'Blues Jam', 'concert', '2026-12-24', '20:00', '{"freq":"weekly","interval":1,"ends":{"kind":"never"}}');
insert into events (organizer_id, venue_id, title, category, start_date, start_time, status)
  values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Secret draft', 'concert', '2026-12-24', '20:00', 'draft');
select pg_temp.check((select count(*) from events) = 2, 'organizer sees own draft');
-- Event images: A can upload into their organizer's folder, not anyone else's.
insert into storage.objects (bucket_id, name) values ('event-images', '10000000-0000-0000-0000-000000000001/poster.jpg');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('event-images', '10000000-0000-0000-0000-0000000000ff/poster.jpg');
  raise exception 'FAILED: uploaded into another organizer''s folder';
exception when insufficient_privilege then raise notice 'ok: cannot upload into another organizer''s folder';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('event-images', 'poster.jpg');
  raise exception 'FAILED: uploaded outside a folder';
exception when insufficient_privilege then raise notice 'ok: cannot upload outside an organizer folder';
end $$;
update events set image_url = 'https://example.supabase.co/storage/v1/object/public/event-images/10000000-0000-0000-0000-000000000001/poster.jpg' where title = 'Blues Jam';
select pg_temp.check((select count(*) from storage.objects) = 1, 'organizer uploads an event image');
-- Tags: up to 5 types (music + event types) and up to 3 venue types.
update events set genres = '{Blues,Jazz}', extra_types = '{happy_hour,karaoke,trivia}', venue_tags = '{Rooftop bar,Pool bar,Dance club}' where title = 'Blues Jam';
select pg_temp.check((select cardinality(extra_types) from events where title = 'Blues Jam') = 3, 'events take 5 type tags and 3 venue tags');
do $$ begin
  update events set genres = '{Blues,Jazz,Rock}' where title = 'Blues Jam';
  raise exception 'FAILED: a 6th type tag was accepted';
exception when check_violation then raise notice 'ok: a 6th type tag is refused';
end $$;
do $$ begin
  update events set venue_tags = '{Rooftop bar,Pool bar,Dance club,Cocktail bar}' where title = 'Blues Jam';
  raise exception 'FAILED: a 4th venue tag was accepted';
exception when check_violation then raise notice 'ok: a 4th venue tag is refused';
end $$;
do $$ begin
  update events set extra_types = '{not_a_type}', genres = '{}', venue_tags = '{}' where title = 'Blues Jam';
  raise exception 'FAILED: unknown event type accepted';
exception when check_violation then raise notice 'ok: unknown event types are refused';
end $$;
-- Profile pictures: A can upload their own picture and their organizer's logo, nobody else's.
insert into storage.objects (bucket_id, name) values ('profile-pictures', 'people/00000000-0000-0000-0000-00000000000a/me.jpg');
insert into storage.objects (bucket_id, name) values ('profile-pictures', 'organizers/10000000-0000-0000-0000-000000000001/logo.jpg');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('profile-pictures', 'people/00000000-0000-0000-0000-00000000000b/me.jpg');
  raise exception 'FAILED: uploaded someone else''s profile picture';
exception when insufficient_privilege then raise notice 'ok: cannot upload someone else''s profile picture';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('profile-pictures', 'organizers/10000000-0000-0000-0000-0000000000ff/logo.jpg');
  raise exception 'FAILED: uploaded another organizer''s logo';
exception when insufficient_privilege then raise notice 'ok: cannot upload another organizer''s logo';
end $$;
update profiles set avatar_url = 'https://example.supabase.co/storage/v1/object/public/profile-pictures/people/00000000-0000-0000-0000-00000000000a/me.jpg' where id = auth.uid();
update organizers set logo_url = 'https://example.supabase.co/storage/v1/object/public/profile-pictures/organizers/10000000-0000-0000-0000-000000000001/logo.jpg' where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.check((select avatar_url is not null from profiles where id = auth.uid()) and (select logo_url is not null from organizers where id = '10000000-0000-0000-0000-000000000001'), 'people and organizers set their pictures');

-- A cannot mark themself verified
do $$ begin
  update organizers set verified = true;
  raise exception 'FAILED: organizer verified themself';
exception when insufficient_privilege then raise notice 'ok: cannot self-verify';
end $$;
-- Too many genres is refused
do $$ begin
  insert into events (organizer_id, venue_id, title, category, start_date, start_time, genres)
    values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'x', 'concert', '2026-12-24', '20:00', '{a,b,c,d,e,f}');
  raise exception 'FAILED: 6 genres accepted';
exception when check_violation then raise notice 'ok: 6 genres refused';
end $$;
insert into plans (user_id, event_id, date, plan) values (auth.uid(), '30000000-0000-0000-0000-000000000001', '2026-12-24', 'going');
insert into plans (user_id, event_id, date, plan, hidden) values (auth.uid(), '30000000-0000-0000-0000-000000000001', '2026-12-31', 'interested', true);
reset role;

-- B searches near the venue: sees the live event, not the draft, and can't edit it.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 1, 'nearby search finds the live event');
select pg_temp.check((select round(miles::numeric, 2) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 0.69, 'distance is right');
select pg_temp.check((select count(*) from events_near(41.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 0, 'far search finds nothing');
select pg_temp.check((select count(*) from events where status = 'draft') = 0, 'others cannot see drafts');
update events set title = 'hacked';
select pg_temp.check((select title from events limit 1) = 'Blues Jam', 'others cannot edit events');
select pg_temp.check((select count(*) from plans) = 0, 'strangers cannot see plans');
select pg_temp.check((select count(*) from profiles) = 1, 'strangers cannot see profiles');
select pg_temp.check((select count(*) from find_profile('groover_00000000000a')) = 1, 'find someone by handle');
insert into friendships (requester, addressee) values (auth.uid(), '00000000-0000-0000-0000-00000000000a');
-- B cannot accept their own request
update friendships set status = 'accepted';
select pg_temp.check((select status from friendships) = 'pending', 'requester cannot accept own request');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from profiles) = 2, 'people with a request between them see each other');
update friendships set status = 'accepted' where requester = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  update friendships set requester = '00000000-0000-0000-0000-00000000000c';
  raise exception 'FAILED: changed who a request is from';
exception when insufficient_privilege then raise notice 'ok: cannot rewrite a request';
end $$;
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from plans) = 1, 'friends see shared plans but not hidden ones');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
update profiles set sharing = 'private' where id = auth.uid();
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from plans) = 0, 'private list hidden from friends');
-- B blocks the organizer: its events leave B's search
insert into blocks (blocked_organizer) values ('10000000-0000-0000-0000-000000000001');
select pg_temp.check((select count(*) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 0, 'blocked organizer hidden');
insert into reports (event_id, reason) values ('30000000-0000-0000-0000-000000000001', 'Wrong date');
select pg_temp.check((select count(*) from reports) = 0, 'reports are not readable by members');
reset role;

-- Invites: B invites friend A to an event; C (not a friend) can't be invited and can't see it.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into invites (recipient, event_id, date) values ('00000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-000000000001', '2026-12-24');
select pg_temp.check((select count(*) from invites) = 1, 'friends can be invited to an event');
do $$ begin
  insert into invites (recipient, event_id, date) values ('00000000-0000-0000-0000-00000000000c', '30000000-0000-0000-0000-000000000001', '2026-12-24');
  raise exception 'FAILED: invited a non-friend';
exception when insufficient_privilege then raise notice 'ok: only friends can be invited';
end $$;
do $$ begin
  insert into invites (sender, recipient, event_id, date) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', '30000000-0000-0000-0000-000000000001', '2026-12-25');
  raise exception 'FAILED: sent an invite as someone else';
exception when insufficient_privilege then raise notice 'ok: cannot send invites as someone else';
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from invites where recipient = auth.uid()) = 1, 'the friend sees the invite');
update invites set seen = true;
select pg_temp.check((select seen from invites), 'the friend can mark it seen');
do $$ begin
  update invites set date = '2027-01-01';
  raise exception 'FAILED: changed an invite date';
exception when insufficient_privilege then raise notice 'ok: invites cannot be rewritten';
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from invites) = 0, 'others cannot see invites');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
delete from invites;
select pg_temp.check((select count(*) from invites) = 0, 'the friend can delete the invite');
reset role;

-- Private events: hidden from search, opened with a password.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into events (id, organizer_id, venue_id, title, category, start_date, start_time, visibility)
  values ('30000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Secret Party', 'concert', '2026-12-26', '21:00', 'private');
select set_event_password('30000000-0000-0000-0000-0000000000f1', 'open sesame');
select pg_temp.check(event_has_password('30000000-0000-0000-0000-0000000000f1'), 'organizer sets a password');
select pg_temp.check((select count(*) from events where title = 'Secret Party') = 1, 'organizer sees own private event');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from events where title = 'Secret Party') = 0, 'private event hidden from others');
select pg_temp.check((select count(*) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31') n where n.event->>'title' = 'Secret Party') = 0, 'private event not in search');
select pg_temp.check(not event_has_password('30000000-0000-0000-0000-0000000000f1'), 'others cannot learn if a password is set');
do $$ begin
  perform set_event_password('30000000-0000-0000-0000-0000000000f1', 'hijack');
  raise exception 'FAILED: changed someone else''s password';
exception when insufficient_privilege then raise notice 'ok: cannot set another organizer''s password';
end $$;
do $$ begin
  perform * from event_passwords;
  raise exception 'FAILED: read password hashes';
exception when insufficient_privilege then raise notice 'ok: password hashes are private';
end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from open_private_event('30000000-0000-0000-0000-0000000000f1', 'wrong')) = 0, 'wrong password opens nothing');
select pg_temp.check((select event->>'title' from open_private_event('30000000-0000-0000-0000-0000000000f1', 'open sesame')) = 'Secret Party', 'right password opens the event');
select pg_temp.check((select venue->>'name' from open_private_event('30000000-0000-0000-0000-0000000000f1', 'open sesame')) = 'The Blue Room', 'opened event comes with its venue');
select pg_temp.check((select count(*) from open_private_event('30000000-0000-0000-0000-000000000001', 'anything')) = 0, 'public events have no password door');
do $$ begin
  for i in 1..10 loop perform open_private_event('30000000-0000-0000-0000-0000000000f1', 'guess' || i); end loop;
  perform open_private_event('30000000-0000-0000-0000-0000000000f1', 'open sesame');
  raise exception 'FAILED: unlimited guesses';
exception when check_violation then raise notice 'ok: too many wrong passwords are refused';
end $$;
reset role;

-- C deletes their account; A deleting theirs removes their events too.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select delete_my_account();
reset role;
select pg_temp.check((select count(*) from events) = 0 and (select count(*) from plans) = 0, 'deleting an account removes its data');

-- Listings added for an organizer before they join, claimed with a private link.
insert into organizers (id, name, role) values ('10000000-0000-0000-0000-0000000000c1', 'Unclaimed Hall', 'Venue');
insert into venues (id, organizer_id, name, type, lat, lng, source, external_id)
  values ('20000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1', 'Unclaimed Hall', 'Concert hall', 34.05, -118.24, 'web', 'unclaimed-hall');
insert into events (organizer_id, venue_id, title, category, start_date, start_time, source, external_id)
  values ('10000000-0000-0000-0000-0000000000c1', '20000000-0000-0000-0000-0000000000c1', 'Real Show', 'concert', '2027-01-10', '20:00', 'web', 'real-show');
insert into organizer_claims (organizer_id, code) values ('10000000-0000-0000-0000-0000000000c1', 'secret-claim-code-123');
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select name from claim_preview('secret-claim-code-123')) = 'Unclaimed Hall', 'claim page shows whose listings');
select pg_temp.check((select count(*) from claim_preview('wrong-code-wrong-code')) = 0, 'wrong code shows nothing');
do $$ begin
  perform * from organizer_claims;
  raise exception 'FAILED: anon read claim codes';
exception when insufficient_privilege then raise notice 'ok: claim codes are private';
end $$;
do $$ begin
  perform claim_organizer('secret-claim-code-123');
  raise exception 'FAILED: anon claimed';
exception when insufficient_privilege then raise notice 'ok: must sign in to claim';
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin
  perform * from organizer_claims;
  raise exception 'FAILED: member read claim codes';
exception when insufficient_privilege then raise notice 'ok: members cannot read claim codes';
end $$;
-- B asks to claim the unclaimed organizer; can't ask twice, can't approve themself, others can't see it.
insert into claim_requests (organizer_id, name, role, email, note) values ('10000000-0000-0000-0000-0000000000c1', 'B', 'venue', 'b@example.com', 'I run the hall');
select pg_temp.check((select count(*) from claim_requests) = 1, 'members can ask to claim an unclaimed organizer');
do $$ begin
  insert into claim_requests (organizer_id, name, role, email) values ('10000000-0000-0000-0000-0000000000c1', 'B', 'venue', 'b@example.com');
  raise exception 'FAILED: asked twice';
exception when unique_violation then raise notice 'ok: one claim request per organizer';
end $$;
do $$ begin
  update claim_requests set status = 'approved';
  raise exception 'FAILED: approved own claim request';
exception when insufficient_privilege then raise notice 'ok: cannot approve own claim request';
end $$;
-- Nobody can edit an unclaimed organizer's events
update events set title = 'Hijacked' where external_id = 'real-show';
select pg_temp.check((select title from events where external_id = 'real-show') = 'Real Show', 'unclaimed listings cannot be edited');
select pg_temp.check(claim_organizer('secret-claim-code-123') = '10000000-0000-0000-0000-0000000000c1', 'B claims with the link');
select pg_temp.check((select owner = auth.uid() and verified from organizers where id = '10000000-0000-0000-0000-0000000000c1'), 'B owns and is verified');
update events set title = 'Real Show (updated)' where external_id = 'real-show';
select pg_temp.check((select title from events where external_id = 'real-show') = 'Real Show (updated)', 'B can edit claimed listings');
update venues set name = 'Claimed Hall' where id = '20000000-0000-0000-0000-0000000000c1';
select pg_temp.check((select name from venues where id = '20000000-0000-0000-0000-0000000000c1') = 'Claimed Hall', 'B can edit claimed venue');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from claim_requests) = 0, 'others cannot see claim requests');
do $$ begin
  insert into claim_requests (organizer_id, name, role, email) values ('10000000-0000-0000-0000-0000000000c1', 'C', 'venue', 'c@example.com');
  raise exception 'FAILED: asked to claim an owned organizer';
exception when insufficient_privilege then raise notice 'ok: claimed organizers cannot be requested';
end $$;
do $$ begin
  perform claim_organizer('secret-claim-code-123');
  raise exception 'FAILED: link used twice';
exception when no_data_found then raise notice 'ok: a link works once';
end $$;
reset role;

-- Easy verification. C (c@example.com) claims an example.com organizer instantly; not one at another domain.
insert into organizers (id, name, role, website) values
  ('10000000-0000-0000-0000-0000000000c2', 'Example Club', 'Venue', 'https://www.example.com/events'),
  ('10000000-0000-0000-0000-0000000000c3', 'Other Hall', 'Venue', 'https://otherhall.org'),
  ('10000000-0000-0000-0000-0000000000c4', 'Third Room', 'Venue', 'https://thirdroom.org');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000d', 'd@gmail.com');
insert into profiles (id, handle) values ('00000000-0000-0000-0000-00000000000d', 'dee') on conflict do nothing;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check(not claim_by_email('10000000-0000-0000-0000-0000000000c3'), 'an email at another domain does not claim');
select pg_temp.check(claim_by_email('10000000-0000-0000-0000-0000000000c2'), 'an email at the organizer''s own domain claims at once');
select pg_temp.check((select owner = auth.uid() and verified from organizers where id = '10000000-0000-0000-0000-0000000000c2'), 'C owns and is verified');
do $$ begin
  perform review_claim_request(gen_random_uuid(), true);
  raise exception 'FAILED: a member reviewed claims';
exception when insufficient_privilege then raise notice 'ok: only admins review claims';
end $$;
reset role;
insert into organizers (id, name, role, website) values ('10000000-0000-0000-0000-0000000000c5', 'Gmail Lounge', 'Venue', 'https://gmaillounge.com');
insert into organizer_claims (organizer_id, code, contact_email) values ('10000000-0000-0000-0000-0000000000c5', 'another-secret-code-456', 'D@gmail.com');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.check(not claim_by_email('10000000-0000-0000-0000-0000000000c3'), 'free email addresses never claim');
select pg_temp.check((select email_hint from claim_hint('10000000-0000-0000-0000-0000000000c5')) = 'D•••@gmail.com', 'claim page shows the public email masked');
select pg_temp.check(claim_by_email('10000000-0000-0000-0000-0000000000c5'), 'signing in with the public email claims at once');
reset role;
update organizers set owner = null where id = '10000000-0000-0000-0000-0000000000c5';
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
insert into claim_requests (organizer_id, name, role, email) values ('10000000-0000-0000-0000-0000000000c3', 'Dee', 'venue', 'd@gmail.com');
insert into claim_requests (organizer_id, name, role, email) values ('10000000-0000-0000-0000-0000000000c4', 'Dee', 'venue', 'd@gmail.com');
reset role;
insert into admins (user_id) values ('00000000-0000-0000-0000-00000000000b');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from claim_requests where status = 'pending' and user_id = '00000000-0000-0000-0000-00000000000d') = 2, 'admins see pending claim requests');
select review_claim_request((select id from claim_requests where organizer_id = '10000000-0000-0000-0000-0000000000c4'), false);
reset role;
insert into organizers (id, name, role, website) values ('10000000-0000-0000-0000-0000000000c6', 'Open Room', 'Venue', 'https://openroom.org');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000e', 'e@gmail.com');
insert into profiles (id, handle) values ('00000000-0000-0000-0000-00000000000e', 'eee') on conflict do nothing;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.check(claim_listing('10000000-0000-0000-0000-0000000000c6') = 'claimed', 'anyone signed in can claim an unclaimed page');
select pg_temp.check((select owner = auth.uid() and not verified from organizers where id = '10000000-0000-0000-0000-0000000000c6'), 'an open claim is not marked verified');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select review_claim_request((select id from claim_requests where organizer_id = '10000000-0000-0000-0000-0000000000c3'), true);
select pg_temp.check((select owner from organizers where id = '10000000-0000-0000-0000-0000000000c3') = '00000000-0000-0000-0000-00000000000d', 'approving hands the listings over');
select pg_temp.check((select status from claim_requests where organizer_id = '10000000-0000-0000-0000-0000000000c4') = 'declined', 'declining marks the request');
select pg_temp.check((select owner from organizers where id = '10000000-0000-0000-0000-0000000000c4') is null, 'declined listings stay unclaimed');
reset role;

-- Signed-out visitors can search live events but cannot delete accounts.
set role anon;
select pg_temp.check((select count(*) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 0, 'anon search works');
-- B (still here) cannot upload as signed-out visitor
do $$ begin
  insert into storage.objects (bucket_id, name) values ('event-images', '10000000-0000-0000-0000-0000000000c1/x.jpg');
  raise exception 'FAILED: anon uploaded';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot upload';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('profile-pictures', 'people/00000000-0000-0000-0000-00000000000a/x.jpg');
  raise exception 'FAILED: anon uploaded a profile picture';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot upload profile pictures';
end $$;
do $$ begin
  perform delete_my_account();
  raise exception 'FAILED: anon ran delete_my_account';
exception when insufficient_privilege then raise notice 'ok: anon cannot delete accounts';
end $$;
reset role;
-- Finding people by name, email, Instagram or username.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d1', 'Dana@Example.com', now()),
  ('00000000-0000-0000-0000-0000000000d2', 'hidden@example.com', now()),
  ('00000000-0000-0000-0000-0000000000d3', 'unconfirmed@example.com', null),
  ('00000000-0000-0000-0000-0000000000d4', 'searcher@example.com', now());
update profiles set display_name = 'Dana  Rivera', instagram = 'dana.art' where id = '00000000-0000-0000-0000-0000000000d1';
update profiles set display_name = 'Dana Hidden', instagram = 'hidden.art', handle = 'hidden_one', discoverable = false where id = '00000000-0000-0000-0000-0000000000d2';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d4');
select pg_temp.check((select array_agg(display_name) from search_people('dana')) = '{Dana  Rivera}', 'found by first name, without people who opted out');
select pg_temp.check((select count(*) from search_people(' RIV ')) = 1, 'found by the start of a last name');
select pg_temp.check((select count(*) from search_people('Dana Rivera')) = 1, 'found by full name');
select pg_temp.check((select count(*) from search_people('ivera')) = 0, 'not found by the middle of a name');
select pg_temp.check((select count(*) from search_people('%')) + (select count(*) from search_people('__')) + (select count(*) from search_people('d')) + (select count(*) from search_people('@')) + (select count(*) from search_people(null)) = 0, 'wildcards and single letters find nobody');
select pg_temp.check((select count(*) from search_people('dana@example.com')) = 1, 'found by exact email');
select pg_temp.check((select count(*) from search_people('dana@example')) + (select count(*) from search_people('@example.com')) = 0, 'part of an email finds nobody');
select pg_temp.check((select count(*) from search_people('unconfirmed@example.com')) = 0, 'unconfirmed emails are not found');
select pg_temp.check((select instagram from search_people('@Dana.Art')) = 'dana.art', 'found by Instagram');
select pg_temp.check((select instagram from search_people('dana')) is null, 'Instagram is shown only when searched for');
select pg_temp.check((select count(*) from search_people('hidden@example.com')) + (select count(*) from search_people('hidden.art')) + (select count(*) from search_people('hidden')) = 0, 'opting out hides name, email and Instagram');
select pg_temp.check((select count(*) from search_people('@hidden_one')) = 1, 'the exact username still works after opting out');
select pg_temp.check((select count(*) from search_people('searcher@example.com')) = 0, 'people do not find themselves');
do $$ begin
  perform count(*) from person_searches;
  raise exception 'FAILED: read the search log';
exception when insufficient_privilege then raise notice 'ok: the search log is private';
end $$;
do $$ begin
  update profiles set instagram = 'https://instagram.com/x' where id = auth.uid();
  raise exception 'FAILED: bad Instagram username accepted';
exception when check_violation then raise notice 'ok: bad Instagram usernames are refused';
end $$;
do $$ begin
  for i in 1..60 loop perform search_people('dana'); end loop;
  raise exception 'FAILED: no search limit';
exception when check_violation then raise notice 'ok: searches are limited';
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into blocks (blocked_profile) values ('00000000-0000-0000-0000-0000000000d2');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.check((select count(*) from search_people('dana@example.com')) = 0, 'blocked people cannot find each other');
reset role;
set role anon;
do $$ begin
  perform search_people('dana');
  raise exception 'FAILED: anon searched for people';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot search for people';
end $$;
reset role;
select 'ALL RLS CHECKS PASSED';

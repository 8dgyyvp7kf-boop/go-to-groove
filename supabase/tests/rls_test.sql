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
-- A cannot mark themself verified
do $$ begin
  update organizers set verified = true;
  raise exception 'FAILED: organizer verified themself';
exception when insufficient_privilege then raise notice 'ok: cannot self-verify';
end $$;
-- Too many genres is refused
do $$ begin
  insert into events (organizer_id, venue_id, title, category, start_date, start_time, genres)
    values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'x', 'concert', '2026-12-24', '20:00', '{a,b,c,d}');
  raise exception 'FAILED: 4 genres accepted';
exception when check_violation then raise notice 'ok: 4 genres refused';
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

-- C deletes their account; A deleting theirs removes their events too.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select delete_my_account();
reset role;
select pg_temp.check((select count(*) from events) = 0 and (select count(*) from plans) = 0, 'deleting an account removes its data');

-- Signed-out visitors can search live events but cannot delete accounts.
set role anon;
select pg_temp.check((select count(*) from events_near(40.0, -75.0, 5, '2026-12-19', '2026-12-31')) = 0, 'anon search works');
do $$ begin
  perform delete_my_account();
  raise exception 'FAILED: anon ran delete_my_account';
exception when insufficient_privilege then raise notice 'ok: anon cannot delete accounts';
end $$;
reset role;
select 'ALL RLS CHECKS PASSED';

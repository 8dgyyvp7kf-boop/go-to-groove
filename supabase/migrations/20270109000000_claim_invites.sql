-- When we emailed an organizer their claim invitation, so nobody is emailed twice.
alter table public.organizer_claims add column if not exists invited_at timestamptz;

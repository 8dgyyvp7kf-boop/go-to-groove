-- Invites: a person invites their friends on Go to Groove to one date of an event.
-- Only friends can be invited, never someone either side has blocked. The person invited
-- sees it in their Friends tab; either side can delete it.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  date date not null,
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (sender, recipient, event_id, date),
  check (sender <> recipient)
);
create index invites_recipient on public.invites (recipient, created_at desc);

alter table public.invites enable row level security;

create policy "see invites I sent or got" on public.invites for select to authenticated
  using (sender = auth.uid() or recipient = auth.uid());
create policy "invite my friends" on public.invites for insert to authenticated
  with check (
    sender = auth.uid()
    and public.are_friends(sender, recipient)
    and not public.is_blocked(sender, recipient)
  );
create policy "mark invites to me seen" on public.invites for update to authenticated
  using (recipient = auth.uid()) with check (recipient = auth.uid());
create policy "delete invites I sent or got" on public.invites for delete to authenticated
  using (sender = auth.uid() or recipient = auth.uid());

revoke all on public.invites from anon;
revoke update on public.invites from authenticated;
grant select, insert, delete on public.invites to authenticated;
grant update (seen) on public.invites to authenticated;

-- Profile pictures for people, and a logo or photo for organizers.
-- Pictures go in the public 'profile-pictures' bucket:
--   people/<user id>/<file>.jpg        uploaded by that person
--   organizers/<organizer id>/<file>.jpg  uploaded by that organizer's owner

alter table public.profiles add column avatar_url text
  check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500));
alter table public.organizers add column logo_url text
  check (logo_url is null or (logo_url ~ '^https://' and char_length(logo_url) <= 500));

-- Organizers may only change some columns; the logo is one of them.
grant update (logo_url) on public.organizers to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-pictures', 'profile-pictures', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- True when the signed-in person may write to this storage path.
create function public.owns_picture_folder(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select case (storage.foldername(path))[1]
    when 'people' then auth.uid() is not null and (storage.foldername(path))[2] = auth.uid()::text
    when 'organizers' then coalesce((
      select public.owns_organizer(f::uuid)
      from (select (storage.foldername(path))[2] as f) x
      where f ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ), false)
    else false
  end;
$$;
revoke execute on function public.owns_picture_folder(text) from public, anon;
grant execute on function public.owns_picture_folder(text) to authenticated;

create policy "anyone can see profile pictures" on storage.objects for select
  using (bucket_id = 'profile-pictures');
create policy "people upload their own pictures" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));
create policy "people replace their own pictures" on storage.objects for update to authenticated
  using (bucket_id = 'profile-pictures' and public.owns_picture_folder(name))
  with check (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));
create policy "people delete their own pictures" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-pictures' and public.owns_picture_folder(name));

-- Friend search shows the picture too. The return type changes, so the function is recreated.
drop function public.find_profile(text);
create function public.find_profile(p_handle text)
returns table (id uuid, handle text, display_name text, color text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.handle, p.display_name, p.color, p.avatar_url from profiles p
  where p.handle = lower(trim(p_handle)) and auth.uid() is not null and p.id <> auth.uid()
    and not public.is_blocked(auth.uid(), p.id);
$$;
revoke execute on function public.find_profile(text) from public, anon;
grant execute on function public.find_profile(text) to authenticated;

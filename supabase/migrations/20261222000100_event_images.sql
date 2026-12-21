-- One main image per event. Organizers upload it to the public 'event-images' bucket, into a folder
-- named after their organizer id; the event keeps the image's public address in events.image_url.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- True when the first folder of a storage path is an organizer the signed-in person owns.
create function public.owns_image_folder(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select public.owns_organizer(f::uuid)
    from (select (storage.foldername(path))[1] as f) x
    where f ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ), false);
$$;
revoke execute on function public.owns_image_folder(text) from public;
grant execute on function public.owns_image_folder(text) to authenticated;

create policy "anyone can see event images" on storage.objects for select
  using (bucket_id = 'event-images');
create policy "organizers upload their event images" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and public.owns_image_folder(name));
create policy "organizers replace their event images" on storage.objects for update to authenticated
  using (bucket_id = 'event-images' and public.owns_image_folder(name))
  with check (bucket_id = 'event-images' and public.owns_image_folder(name));
create policy "organizers delete their event images" on storage.objects for delete to authenticated
  using (bucket_id = 'event-images' and public.owns_image_folder(name));

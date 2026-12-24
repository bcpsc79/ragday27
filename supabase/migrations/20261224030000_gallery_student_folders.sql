-- Gallery: one folder per student, named after them. Nobody makes or names
-- folders any more.

begin;

alter table public.gallery_albums add column owner text unique;
drop index public.gallery_albums_name;
alter table public.gallery_albums drop constraint gallery_albums_name_check;
alter table public.gallery_albums
  add constraint gallery_albums_name_check check (char_length(btrim(name)) between 1 and 80);

-- Photos already uploaded move into their uploader's folder.
insert into public.gallery_albums (name, owner)
  select distinct on (owner) owner_name, owner from public.gallery_photos;
update public.gallery_photos p set album_id = a.id
  from public.gallery_albums a where a.owner = p.owner;
delete from public.gallery_albums where owner is null;
alter table public.gallery_albums alter column owner set not null;

-- Same arguments as before, so the app that is already running keeps working.
-- p_album is no longer used.
create or replace function public.gallery_add(
  p_owner text, p_owner_name text, p_status text, p_album text,
  p_url text, p_thumb_url text, p_width int, p_height int, p_bytes int
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_album uuid;
  v_id uuid;
begin
  insert into public.gallery_albums (name, owner) values (p_owner_name, p_owner)
    on conflict (owner) do update set name = excluded.name
    returning id into v_album;

  insert into public.gallery_photos
    (album_id, url, thumb_url, width, height, bytes, owner, owner_name, status)
  values
    (v_album, p_url, p_thumb_url, p_width, p_height, p_bytes, p_owner, p_owner_name, p_status)
  returning id into v_id;
  return v_id;
end $$;

commit;

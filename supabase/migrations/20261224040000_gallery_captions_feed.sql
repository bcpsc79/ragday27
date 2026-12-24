-- Gallery: a few words on each photo, and a feed that keeps each folder's
-- photos together, the folder with the newest photo first.

begin;

alter table public.gallery_photos
  add column caption text not null default '' check (char_length(caption) <= 200);

create view public.gallery_feed with (security_invoker = true) as
  select p.*, max(p.created_at) over (partition by p.album_id) as album_latest
  from public.gallery_photos p
  where p.status = 'live';

revoke all on public.gallery_feed from anon, authenticated;
grant select on public.gallery_feed to service_role;

commit;

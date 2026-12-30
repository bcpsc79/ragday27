-- Gallery: photos only girls and admins may see. Their files are kept under
-- girls/ in the bucket and handed out by the app, never by nginx.

begin;

alter table public.gallery_photos
  add column audience text not null default 'all' check (audience in ('all', 'girls'));

-- Made again so that p.* includes the new column.
drop view public.gallery_feed;
create view public.gallery_feed with (security_invoker = true) as
  select p.*, max(p.created_at) over (partition by p.album_id) as album_latest
  from public.gallery_photos p
  where p.status = 'live';

-- The folder list for everyone else: no girls-only photo counted or used as a
-- cover. The server that is already running keeps using gallery_album_list.
create view public.gallery_album_list_public with (security_invoker = true) as
  select a.id, a.name, count(*)::int as photos,
    (array_agg(p.thumb_url order by p.created_at desc))[1] as cover,
    max(p.created_at) as latest
  from public.gallery_albums a
  join public.gallery_photos p
    on p.album_id = a.id and p.status = 'live' and p.audience = 'all'
  group by a.id;

revoke all on public.gallery_feed, public.gallery_album_list_public from anon, authenticated;
grant select on public.gallery_feed, public.gallery_album_list_public to service_role;

commit;

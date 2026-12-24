-- Gallery: photos the batch uploads. Files are in MinIO; these rows hold their
-- public addresses. Only the app's server (service_role) reads or writes here:
-- it decides who may see and change what.

begin;

create table public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);
create unique index gallery_albums_name on public.gallery_albums (lower(btrim(name)));

create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.gallery_albums (id) on delete set null,
  url text not null check (url ~ '^https?://[^[:space:]]+/gallery/[0-9a-f-]{36}\.avif$'),
  thumb_url text not null check (thumb_url ~ '^https?://[^[:space:]]+/thumbs/[0-9a-f-]{36}\.avif$'),
  width int not null check (width > 0),
  height int not null check (height > 0),
  bytes int not null check (bytes > 0),
  -- "student:<6 digit ID>" or "staff:<profile id>".
  owner text not null check (owner ~ '^(student|staff):[0-9a-f-]+$'),
  owner_name text not null,
  -- pending: waits for an admin. hidden: someone reported it.
  status text not null check (status in ('pending', 'live', 'hidden')),
  created_at timestamptz not null default now()
);
create index gallery_photos_feed on public.gallery_photos (status, created_at desc);
create index gallery_photos_album on public.gallery_photos (album_id, status, created_at desc);
create index gallery_photos_owner on public.gallery_photos (owner);

create table public.gallery_reactions (
  photo_id uuid not null references public.gallery_photos (id) on delete cascade,
  person text not null,
  emoji text not null check (emoji in ('❤️', '😂', '😮', '🔥')),
  primary key (photo_id, person, emoji)
);

-- One report per person per photo, so a restored photo can't be hidden again by
-- the same person.
create table public.gallery_reports (
  photo_id uuid not null references public.gallery_photos (id) on delete cascade,
  person text not null,
  created_at timestamptz not null default now(),
  primary key (photo_id, person)
);

-- Saves one photo, making its album if the name is new. The lock stops two
-- uploads making the same album at once. There is no limit on how many.
create function public.gallery_add(
  p_owner text, p_owner_name text, p_status text, p_album text,
  p_url text, p_thumb_url text, p_width int, p_height int, p_bytes int
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_album uuid;
  v_name text := nullif(btrim(p_album), '');
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('gallery_add'));

  if v_name is not null then
    select id into v_album from public.gallery_albums
      where lower(btrim(name)) = lower(v_name);
    if v_album is null then
      insert into public.gallery_albums (name) values (v_name) returning id into v_album;
    end if;
  end if;

  insert into public.gallery_photos
    (album_id, url, thumb_url, width, height, bytes, owner, owner_name, status)
  values
    (v_album, p_url, p_thumb_url, p_width, p_height, p_bytes, p_owner, p_owner_name, p_status)
  returning id into v_id;
  return v_id;
end $$;

-- Albums that have something to show, with their newest photo as the cover.
create view public.gallery_album_list with (security_invoker = true) as
  select a.id, a.name, count(*)::int as photos,
    (array_agg(p.thumb_url order by p.created_at desc))[1] as cover,
    max(p.created_at) as latest
  from public.gallery_albums a
  join public.gallery_photos p on p.album_id = a.id and p.status = 'live'
  group by a.id;

alter table public.gallery_albums enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.gallery_reactions enable row level security;
alter table public.gallery_reports enable row level security;

revoke all on public.gallery_albums, public.gallery_photos, public.gallery_reactions,
  public.gallery_reports, public.gallery_album_list from anon, authenticated;
grant all on public.gallery_albums, public.gallery_photos, public.gallery_reactions,
  public.gallery_reports, public.gallery_album_list to service_role;
revoke all on function public.gallery_add(text, text, text, text, text, text, int, int, int)
  from public, anon, authenticated;
grant execute on function public.gallery_add(text, text, text, text, text, text, int, int, int)
  to service_role;

commit;

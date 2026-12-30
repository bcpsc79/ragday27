-- Gallery: who opened each girls-only photo, and the code hidden in the copy
-- they were given, so a leaked copy can be traced to an account.

begin;

create table public.gallery_viewers (
  person text primary key,
  name text not null,
  -- 40 random bits: what the watermark can carry.
  code bigint not null unique
    default ('x' || substr(md5(gen_random_uuid()::text), 1, 10))::bit(40)::bigint
);

create table public.gallery_views (
  person text not null references public.gallery_viewers,
  photo text not null,
  kind text not null check (kind in ('gallery', 'thumbs')),
  first_at timestamptz not null default now(),
  primary key (person, photo, kind)
);

alter table public.gallery_viewers enable row level security;
alter table public.gallery_views enable row level security;
revoke all on public.gallery_viewers, public.gallery_views from anon, authenticated;
grant select, insert on public.gallery_viewers, public.gallery_views to service_role;

commit;

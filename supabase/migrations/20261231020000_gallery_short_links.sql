-- Gallery: a photo's link carries the first six characters of its ID, so no two
-- photos may share them.

begin;

create unique index gallery_photos_code on public.gallery_photos (left(id::text, 6));

-- A new photo whose ID would clash is given another one.
create function public.gallery_photo_code() returns trigger
language plpgsql set search_path = '' as $$
begin
  while exists (
    select 1 from public.gallery_photos where left(id::text, 6) = left(new.id::text, 6)
  ) loop
    new.id := gen_random_uuid();
  end loop;
  return new;
end;
$$;

create trigger gallery_photo_code before insert on public.gallery_photos
  for each row execute function public.gallery_photo_code();

commit;

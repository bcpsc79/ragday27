-- Photos: a receipt on an expense and a picture on a team profile. The files are
-- in MinIO on the server; these columns hold their public address.

begin;

alter table public.expenses
  add column receipt_url text
    check (receipt_url ~ '^https?://[^[:space:]]+/receipts/[0-9a-f-]{36}\.(jpg|png|webp)$');

alter table public.profiles
  add column avatar_url text
    check (avatar_url ~ '^https?://[^[:space:]]+/avatars/[0-9a-f-]{36}\.(jpg|png|webp)$');

grant insert (receipt_url) on public.expenses to authenticated;

-- The picture is the only thing a person can change on their own profile.
grant update (avatar_url) on public.profiles to authenticated;
create policy "team changes own picture" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select private.is_staff()))
  with check (id = (select auth.uid()));

commit;

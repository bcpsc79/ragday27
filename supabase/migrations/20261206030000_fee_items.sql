-- The "What your fee pays for" table moves into the database so the admin can
-- change it: what each cost is, and how many students share it. The fee itself
-- stays a number the admin sets, so rounding is their call.
-- Run after 20261206020000_fee_400.sql.

begin;

alter table public.settings
  add column students int not null default 350
    check (students between 1 and 10000);
grant update (students) on public.settings to authenticated;

create table public.fee_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  -- Cost for the whole batch, in taka.
  cost int not null check (cost between 0 and 10000000),
  sort int not null default 0
);

insert into public.fee_items (name, cost, sort) values
  ('Teachers’ gifts and bouquets', 11400, 1),
  ('Videographer', 20000, 2),
  ('Cake, 22 kg', 28600, 3),
  ('Food and drinks', 70000, 4),
  ('Photo booth, banner, cards and decorations', 10000, 5);

alter table public.fee_items enable row level security;

create policy "anyone reads fee items" on public.fee_items
  for select to anon, authenticated using (true);
create policy "admin adds fee items" on public.fee_items
  for insert to authenticated with check ((select private.is_admin()));
create policy "admin changes fee items" on public.fee_items
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin removes fee items" on public.fee_items
  for delete to authenticated using ((select private.is_admin()));

revoke all on public.fee_items from anon, authenticated;
grant all on public.fee_items to service_role;
grant select on public.fee_items to anon, authenticated;
grant insert, update, delete on public.fee_items to authenticated;

commit;

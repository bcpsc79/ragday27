-- Rag Day 27 backend: staff roles, registrations and bKash payments, money
-- given to managers, and expenses. Run once, as a whole, on an empty project.

begin;

create schema if not exists private;

-- Staff. Students never get an account.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  role text not null check (role in ('admin', 'manager')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Security definer so that policies on profiles can ask without recursing.
create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active and role = 'admin'
  );
$$;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active
  );
$$;

-- One row of settings. The payment step appears on the join page once both the
-- fee and the receiving bKash number are filled in.
create table public.settings (
  id int primary key default 1 check (id = 1),
  fee int not null default 0 check (fee between 0 and 1000000),
  bkash_number text not null default '' check (bkash_number ~ '^(01[3-9][0-9]{8})?$'),
  bkash_method text not null default 'Send Money'
    check (bkash_method in ('Send Money', 'Payment'))
);
insert into public.settings default values;

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  nickname text check (char_length(nickname) <= 20),
  section text not null check (char_length(btrim(section)) between 1 and 20),
  roll text not null check (roll ~ '^[0-9]{1,6}$'),
  phone text not null check (phone ~ '^(\+?880|0)1[3-9][0-9]{8}$'),
  -- Approval and rejection emails go here.
  email text not null check (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  shirt_size text not null check (shirt_size in ('S', 'M', 'L', 'XL', 'XXL')),
  -- The 11 digit number the student paid from, and optionally the transaction ID.
  bkash_number text check (bkash_number ~ '^01[3-9][0-9]{8}$'),
  payment_ref text check (char_length(payment_ref) between 4 and 40),
  -- unpaid: nothing sent. submitted: waiting for an admin to find the money.
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'submitted', 'paid', 'rejected')),
  payment_note text not null default '' check (char_length(payment_note) <= 200),
  paid_amount int check (paid_amount between 1 and 1000000),
  paid_at timestamptz,
  paid_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((payment_status = 'paid') = (paid_amount is not null))
);
create unique index registrations_student on public.registrations (lower(btrim(section)), roll);
create unique index registrations_payment_ref on public.registrations (upper(payment_ref));

-- Money the admin hands to a manager. A negative amount is money handed back.
create table public.allocations (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id),
  amount int not null check (amount <> 0 and abs(amount) <= 10000000),
  note text not null default '' check (char_length(note) <= 200),
  given_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);
create index allocations_manager on public.allocations (manager_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (category in ('Food', 'Shirt', 'Decoration', 'Sound', 'Transport', 'Other')),
  amount int not null check (amount between 1 and 10000000),
  spent_on date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '' check (char_length(review_note) <= 200),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index expenses_manager on public.expenses (manager_id);

-- A new registration that names a paying number goes straight to the check queue.
create function private.queue_payment() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.payment_status = 'unpaid' and new.bkash_number is not null then
    new.payment_status := 'submitted';
  end if;
  return new;
end;
$$;
create trigger registrations_payment before insert on public.registrations
  for each row execute function private.queue_payment();

create function private.stamp_review() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'pending' then
    new.reviewed_by := null;
    new.reviewed_at := null;
  elsif tg_op = 'INSERT' or new.status is distinct from old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;
create trigger expenses_review before insert or update on public.expenses
  for each row execute function private.stamp_review();

-- Row level security -------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.registrations enable row level security;
alter table public.allocations enable row level security;
alter table public.expenses enable row level security;

create policy "staff read own profile, admin reads all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "anyone reads settings" on public.settings
  for select to anon, authenticated using (true);
create policy "admin changes settings" on public.settings
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "anyone registers" on public.registrations
  for insert to anon, authenticated
  with check (
    payment_status in ('unpaid', 'submitted')
    and paid_amount is null
    -- While payment is open, a paying number is required.
    and (
      registrations.bkash_number is not null
      or exists (
        select 1 from public.settings s
        where s.fee = 0 or s.bkash_number = ''
      )
    )
  );
create policy "admin reads registrations" on public.registrations
  for select to authenticated using ((select private.is_admin()));
create policy "admin confirms payments" on public.registrations
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin removes registrations" on public.registrations
  for delete to authenticated using ((select private.is_admin()));

create policy "manager reads own money, admin reads all" on public.allocations
  for select to authenticated
  using (
    (select private.is_admin())
    or (manager_id = (select auth.uid()) and (select private.is_staff()))
  );
create policy "admin gives money" on public.allocations
  for insert to authenticated
  with check (
    (select private.is_admin())
    and given_by = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = manager_id and p.role = 'manager'
    )
  );
create policy "admin removes allocations" on public.allocations
  for delete to authenticated using ((select private.is_admin()));

create policy "manager reads own expenses, admin reads all" on public.expenses
  for select to authenticated
  using (
    (select private.is_admin())
    or (manager_id = (select auth.uid()) and (select private.is_staff()))
  );
create policy "manager submits pending expenses" on public.expenses
  for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      (select private.is_staff())
      and manager_id = (select auth.uid())
      and status = 'pending'
      and review_note = ''
    )
  );
create policy "admin reviews expenses" on public.expenses
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin removes any, manager removes own pending" on public.expenses
  for delete to authenticated
  using (
    (select private.is_admin())
    or (
      manager_id = (select auth.uid())
      and status = 'pending'
      and (select private.is_staff())
    )
  );

-- Totals. security_invoker keeps the row policies above in force.
create view public.manager_balances with (security_invoker = true) as
select
  p.id,
  p.full_name,
  p.role,
  p.active,
  coalesce(a.total, 0) as given,
  coalesce(e.approved, 0) as spent,
  coalesce(e.pending, 0) as pending,
  coalesce(a.total, 0) - coalesce(e.approved, 0) as balance
from public.profiles p
left join (
  select manager_id, sum(amount) as total
  from public.allocations group by manager_id
) a on a.manager_id = p.id
left join (
  select
    manager_id,
    sum(amount) filter (where status = 'approved') as approved,
    sum(amount) filter (where status = 'pending') as pending
  from public.expenses group by manager_id
) e on e.manager_id = p.id;

create view public.finance_summary with (security_invoker = true) as
select
  (select count(*) from public.registrations) as registered,
  (select count(paid_amount) from public.registrations) as paid,
  (select count(*) from public.registrations where payment_status = 'submitted') as to_check,
  (select coalesce(sum(paid_amount), 0) from public.registrations) as collected,
  (select coalesce(sum(amount), 0) from public.expenses where status = 'approved') as spent,
  (select coalesce(sum(amount), 0) from public.expenses where status = 'pending') as pending,
  (select coalesce(sum(balance), 0) from public.manager_balances where role = 'manager') as with_managers;

-- What the public may see: totals and approved expenses. No names.
create function public.public_totals()
returns table (collected bigint, spent bigint)
language sql stable security definer set search_path = ''
as $$
  select
    (select coalesce(sum(paid_amount), 0) from public.registrations),
    (select coalesce(sum(amount), 0) from public.expenses where status = 'approved');
$$;

create function public.public_expenses()
returns table (id uuid, title text, category text, amount int, spent_on date)
language sql stable security definer set search_path = ''
as $$
  select e.id, e.title, e.category, e.amount, e.spent_on
  from public.expenses e
  where e.status = 'approved'
  order by e.spent_on desc, e.created_at desc;
$$;

-- Grants. Start from nothing, then allow exactly what the app uses.
revoke all on public.profiles, public.settings, public.registrations,
  public.allocations, public.expenses, public.manager_balances,
  public.finance_summary from anon, authenticated;

grant all on public.profiles, public.settings, public.registrations,
  public.allocations, public.expenses, public.manager_balances,
  public.finance_summary to service_role;

grant select on public.profiles to authenticated;

grant select on public.settings to anon, authenticated;
grant update (fee, bkash_number, bkash_method) on public.settings to authenticated;

grant insert (full_name, nickname, section, roll, phone, email, shirt_size,
  bkash_number, payment_ref)
  on public.registrations to anon, authenticated;
grant select, delete on public.registrations to authenticated;
grant update (payment_status, payment_note, paid_amount, paid_at, paid_by)
  on public.registrations to authenticated;

grant select, delete on public.allocations to authenticated;
grant insert (manager_id, amount, note) on public.allocations to authenticated;

grant select, delete on public.expenses to authenticated;
grant insert (manager_id, title, category, amount, spent_on, status)
  on public.expenses to authenticated;
grant update (status, review_note) on public.expenses to authenticated;

grant select on public.manager_balances, public.finance_summary to authenticated;

grant usage on schema private to authenticated;
revoke all on function private.is_admin(), private.is_staff() from public;
grant execute on function private.is_admin(), private.is_staff() to authenticated;

revoke all on function public.public_totals(), public.public_expenses() from public;
grant execute on function public.public_totals(), public.public_expenses()
  to anon, authenticated, service_role;

commit;

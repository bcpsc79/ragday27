-- One simple money trail.
--
-- Expenses count at once and carry a receipt. A mistake is voided with a
-- reason, never deleted or approved. Money handed to a team member waits until
-- that person confirms it. A correction needs a reason and is shown publicly.
-- Everyone who holds money, the admin included, is worked out the same way:
-- money in, minus money spent.
--
-- Run once, as a whole, after the earlier migrations. Expenses that were still
-- waiting for approval now count. Rejected ones become voided.

begin;

-- Expenses ------------------------------------------------------------------

drop policy "manager submits pending expenses" on public.expenses;
drop policy "admin reviews expenses" on public.expenses;
drop policy "admin removes any, manager removes own pending" on public.expenses;
drop trigger expenses_review on public.expenses;
drop function private.stamp_review();

drop view public.finance_summary;
drop view public.manager_balances;

alter table public.expenses
  add column voided_at timestamptz,
  add column voided_by uuid references public.profiles (id),
  add column void_reason text
    check (void_reason is null or char_length(btrim(void_reason)) between 1 and 200),
  add constraint expenses_void_together
    check ((voided_at is null) = (void_reason is null));

update public.expenses
set voided_at = coalesce(reviewed_at, now()),
    voided_by = reviewed_by,
    void_reason = coalesce(nullif(btrim(review_note), ''), 'Rejected')
where status = 'rejected';

alter table public.expenses
  drop column status,
  drop column review_note,
  drop column reviewed_by,
  drop column reviewed_at;

create function private.stamp_void() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.void_reason is not null then
    new.voided_at := now();
    new.voided_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger expenses_void before update on public.expenses
  for each row execute function private.stamp_void();

create policy "staff add expenses with a receipt" on public.expenses
  for insert to authenticated
  with check (
    receipt_url is not null
    and (
      (select private.is_admin())
      or ((select private.is_staff()) and manager_id = (select auth.uid()))
    )
  );
-- Only the admin voids, and only once. A voided expense stays on the list.
create policy "admin voids expenses" on public.expenses
  for update to authenticated
  using ((select private.is_admin()) and voided_at is null)
  with check ((select private.is_admin()));

revoke delete on public.expenses from authenticated;
grant update (void_reason) on public.expenses to authenticated;

-- Money handed to a team member --------------------------------------------

alter table public.allocations
  add column kind text not null default 'handover'
    check (kind in ('handover', 'correction')),
  add column confirmed_at timestamptz;

-- Everything recorded so far was already agreed by hand.
update public.allocations
set confirmed_at = created_at,
    kind = case when note like 'Cash count%' then 'correction' else 'handover' end;

-- A hand over waits for the team member. A correction counts at once.
create function private.stamp_transfer() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.confirmed_at := case when new.kind = 'correction' then now() end;
  return new;
end;
$$;
create trigger allocations_confirm before insert on public.allocations
  for each row execute function private.stamp_transfer();

drop policy "admin gives money" on public.allocations;
create policy "admin gives money" on public.allocations
  for insert to authenticated
  with check (
    (select private.is_admin())
    and given_by = (select auth.uid())
    and char_length(btrim(note)) > 0
    and exists (
      select 1 from public.profiles p
      where p.id = manager_id and p.role = 'manager'
    )
  );

-- Once confirmed, a record stays. A wrong one is fixed with a correction.
drop policy "admin removes allocations" on public.allocations;
create policy "admin removes waiting hand overs" on public.allocations
  for delete to authenticated
  using ((select private.is_admin()) and confirmed_at is null);

grant insert (kind) on public.allocations to authenticated;

-- The team member confirms they got (or handed back) exactly this money.
create function public.confirm_transfer(transfer uuid)
returns table (amount int)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    update public.allocations a
    set confirmed_at = now()
    where a.id = transfer and a.manager_id = auth.uid()
      and a.confirmed_at is null
    returning a.amount;
end;
$$;
revoke all on function public.confirm_transfer(uuid) from public, anon;
grant execute on function public.confirm_transfer(uuid) to authenticated;

-- Totals --------------------------------------------------------------------

-- What a person holds: cash taken from students, plus confirmed money from the
-- admin, minus what they spent. "waiting" is not counted until confirmed.
create view public.manager_balances with (security_invoker = true) as
select
  p.id,
  p.full_name,
  p.role,
  p.active,
  coalesce(a.total, 0) as given,
  coalesce(c.total, 0) as collected,
  coalesce(e.total, 0) as spent,
  coalesce(a.total, 0) + coalesce(c.total, 0) - coalesce(e.total, 0) as balance,
  coalesce(w.total, 0) as waiting
from public.profiles p
left join (
  select manager_id, sum(amount) as total
  from public.allocations where confirmed_at is not null group by manager_id
) a on a.manager_id = p.id
left join (
  select manager_id, sum(amount) as total
  from public.allocations where confirmed_at is null group by manager_id
) w on w.manager_id = p.id
left join (
  select manager_id, sum(amount) as total
  from public.expenses where voided_at is null group by manager_id
) e on e.manager_id = p.id
left join (
  select paid_by, sum(paid_amount) as total
  from public.registrations where payment_method = 'cash' group by paid_by
) c on c.paid_by = p.id;

create view public.finance_summary with (security_invoker = true) as
select
  (select count(*) from public.registrations) as registered,
  (select count(paid_amount) from public.registrations) as paid,
  (select count(*) from public.registrations where payment_status = 'submitted') as to_check,
  (select coalesce(sum(paid_amount), 0) from public.registrations) as collected,
  (select coalesce(sum(amount), 0) from public.expenses where voided_at is null) as spent,
  (select coalesce(sum(balance), 0) from public.manager_balances where role = 'manager') as with_managers,
  (select coalesce(sum(waiting), 0) from public.manager_balances where role = 'manager') as waiting,
  (select count(*) from public.registrations
    where payment_method = 'cash' and payment_status = 'unpaid') as cash_due;

revoke all on public.manager_balances, public.finance_summary
  from anon, authenticated;
grant all on public.manager_balances, public.finance_summary to service_role;
grant select on public.manager_balances, public.finance_summary to authenticated;

-- What the public sees -------------------------------------------------------

create or replace function public.public_totals()
returns table (collected bigint, spent bigint)
language sql stable security definer set search_path = ''
as $$
  select
    (select coalesce(sum(paid_amount), 0) from public.registrations),
    (select coalesce(sum(amount), 0) from public.expenses where voided_at is null);
$$;

-- Voided expenses stay on the list, with the reason.
drop function public.public_expenses();
create function public.public_expenses()
returns table (id uuid, title text, category text, amount int, spent_on date,
  spent_by text, receipt_url text, void_reason text)
language sql stable security definer set search_path = ''
as $$
  select e.id, e.title, e.category, e.amount, e.spent_on, p.full_name,
    e.receipt_url, e.void_reason
  from public.expenses e
  join public.profiles p on p.id = e.manager_id
  order by e.spent_on desc, e.created_at desc;
$$;

-- Everyone who holds money, the admin first. The admin's share is what students
-- paid that is not with a team member. Money in minus spent is always holding.
drop function public.public_holders();
create function public.public_holders()
returns table (name text, money_in bigint, spent bigint, holding bigint)
language sql stable security definer set search_path = ''
as $$
  select h.name, h.money_in, h.spent, h.money_in - h.spent
  from (
    select
      0 as place,
      coalesce(
        (select string_agg(b.full_name, ', ' order by b.full_name)
         from public.manager_balances b where b.role = 'admin' and b.active),
        'Admin') as name,
      (t.collected - (
        select coalesce(sum(m.given + m.collected), 0)
        from public.manager_balances m where m.role = 'manager'
      ))::bigint as money_in,
      (select coalesce(sum(b.spent), 0)
       from public.manager_balances b where b.role = 'admin')::bigint as spent
    from public.public_totals() t
    union all
    select 1, m.full_name, (m.given + m.collected)::bigint, m.spent::bigint
    from public.manager_balances m
    where m.role = 'manager' and (m.given + m.collected <> 0 or m.spent <> 0)
  ) h
  order by h.place, h.name;
$$;

-- Balance corrections, with the reason the admin gave.
create function public.public_corrections()
returns table (id uuid, made_on timestamptz, name text, amount int, note text)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.created_at, p.full_name, a.amount, a.note
  from public.allocations a
  join public.profiles p on p.id = a.manager_id
  where a.kind = 'correction'
  order by a.created_at desc;
$$;

revoke all on function public.public_expenses(), public.public_holders(),
  public.public_corrections() from public;
grant execute on function public.public_expenses(), public.public_holders(),
  public.public_corrections() to anon, authenticated, service_role;

commit;

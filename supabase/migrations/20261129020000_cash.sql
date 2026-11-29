-- Paying in cash, by hand. A student registers as "cash" and picks who to pay.
-- That person marks the money received, and it counts as money they hold.

begin;

alter table public.registrations
  add column payment_method text not null default 'bkash'
    check (payment_method in ('bkash', 'cash')),
  -- Who the student chose to hand cash to.
  add column pay_to uuid references public.profiles (id) on delete set null,
  add constraint registrations_cash_has_no_number
    check (payment_method = 'bkash' or (bkash_number is null and payment_ref is null)),
  add constraint registrations_bkash_has_no_payee
    check (payment_method = 'cash' or pay_to is null);

grant insert (payment_method, pay_to) on public.registrations to anon, authenticated;

-- The names a student can pick from. Visible to anyone, names only.
create function public.cash_collectors()
returns table (id uuid, full_name text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.full_name
  from public.profiles p
  where p.active and p.role = 'manager'
  order by p.full_name;
$$;
revoke all on function public.cash_collectors() from public;
grant execute on function public.cash_collectors()
  to anon, authenticated, service_role;

-- Nothing is saved while registration is closed. bKash needs the paying number,
-- cash needs a listed name and waits as unpaid until that person receives it.
alter policy "anyone registers" on public.registrations
  with check (
    paid_amount is null
    and (
      (payment_method = 'bkash' and payment_status = 'submitted' and bkash_number is not null)
      or (
        payment_method = 'cash' and payment_status = 'unpaid'
        and pay_to in (select c.id from public.cash_collectors() c)
      )
    )
    and exists (
      select 1 from public.settings s
      where s.fee > 0 and s.bkash_number <> ''
    )
  );

create policy "team reads cash they received" on public.registrations
  for select to authenticated
  using (
    payment_method = 'cash'
    and paid_by = (select auth.uid())
    and (select private.is_staff())
  );

-- Who is still to hand cash to the caller. No phone numbers or emails.
create function public.cash_waiting()
returns table (id uuid, full_name text, section text, roll text, shirt_size text)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.full_name, r.section, r.roll, r.shirt_size
  from public.registrations r
  where private.is_staff() and r.pay_to = auth.uid()
    and r.payment_method = 'cash' and r.payment_status = 'unpaid'
  order by r.section, r.roll::int;
$$;

-- Marks one cash registration as received by the caller, for exactly the fee.
-- Returns who to email, or nothing if it was not waiting for cash.
create function public.receive_cash(registration uuid)
returns table (full_name text, email text)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    update public.registrations r
    set payment_status = 'paid', payment_note = '', paid_amount = s.fee,
      paid_at = now(), paid_by = auth.uid()
    from public.settings s
    where r.id = registration and r.pay_to = auth.uid() and s.fee > 0
      and r.payment_method = 'cash' and r.payment_status = 'unpaid'
    returning r.full_name, r.email;
end;
$$;

revoke all on function public.cash_waiting(), public.receive_cash(uuid)
  from public, anon;
grant execute on function public.cash_waiting(), public.receive_cash(uuid)
  to authenticated;

-- A balance now includes the cash taken from students. New columns go last.
create or replace view public.manager_balances with (security_invoker = true) as
select
  p.id,
  p.full_name,
  p.role,
  p.active,
  coalesce(a.total, 0) as given,
  coalesce(e.approved, 0) as spent,
  coalesce(e.pending, 0) as pending,
  coalesce(a.total, 0) + coalesce(c.total, 0) - coalesce(e.approved, 0) as balance,
  coalesce(c.total, 0) as collected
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
) e on e.manager_id = p.id
left join (
  select paid_by, sum(paid_amount) as total
  from public.registrations where payment_method = 'cash' group by paid_by
) c on c.paid_by = p.id;

create or replace view public.finance_summary with (security_invoker = true) as
select
  (select count(*) from public.registrations) as registered,
  (select count(paid_amount) from public.registrations) as paid,
  (select count(*) from public.registrations where payment_status = 'submitted') as to_check,
  (select coalesce(sum(paid_amount), 0) from public.registrations) as collected,
  (select coalesce(sum(amount), 0) from public.expenses where status = 'approved') as spent,
  (select coalesce(sum(amount), 0) from public.expenses where status = 'pending') as pending,
  (select coalesce(sum(balance), 0) from public.manager_balances where role = 'manager') as with_managers,
  (select count(*) from public.registrations
    where payment_method = 'cash' and payment_status = 'unpaid') as cash_due;

commit;

-- "Who has the money": an admin's share now counts transfers and corrections on
-- the admin's own account. Before, the two rows of a transfer recorded by that
-- admin cancelled out, so the table did not move.

begin;

create or replace function public.public_holders()
returns table (name text, money_in bigint, spent bigint, holding bigint)
language sql stable security definer set search_path = ''
as $$
  select h.name, h.money_in, h.spent, h.money_in - h.spent
  from (
    select 0 as place, mb.full_name as name,
      (mb.collected + mb.given - coalesce(ao.total, 0))::bigint as money_in,
      mb.spent::bigint as spent
    from public.manager_balances mb
    -- What this admin handed to, or corrected for, someone else.
    left join (
      select given_by, sum(amount) as total from public.allocations
      where confirmed_at is not null and kind <> 'transfer'
        and manager_id <> given_by
      group by given_by
    ) ao on ao.given_by = mb.id
    where mb.role = 'admin' and mb.active
      and (mb.collected + mb.given - coalesce(ao.total, 0) <> 0 or mb.spent <> 0)
    union all
    select 1, m.full_name, (m.given + m.collected)::bigint, m.spent::bigint
    from public.manager_balances m
    where m.role in ('manager', 'senior_manager')
      and (m.given + m.collected <> 0 or m.spent <> 0)
  ) h
  order by h.place, h.name;
$$;

commit;

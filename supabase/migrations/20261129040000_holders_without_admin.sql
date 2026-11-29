-- The public "who has the money" list shows team members only. The admin sorts
-- the money and is not listed.

begin;

create or replace function public.public_holders()
returns table (name text, spent bigint, money_left bigint)
language sql stable security definer set search_path = ''
as $$
  select m.full_name, m.spent::bigint, m.balance::bigint
  from public.manager_balances m
  where m.role = 'manager' and (m.spent <> 0 or m.balance <> 0)
  order by m.full_name;
$$;

commit;

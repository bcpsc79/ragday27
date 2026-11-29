-- The public expense page now says who spent each amount, and who is holding
-- the money that is left.

begin;

drop function public.public_expenses();
create function public.public_expenses()
returns table (id uuid, title text, category text, amount int, spent_on date, spent_by text)
language sql stable security definer set search_path = ''
as $$
  select e.id, e.title, e.category, e.amount, e.spent_on, p.full_name
  from public.expenses e
  join public.profiles p on p.id = e.manager_id
  where e.status = 'approved'
  order by e.spent_on desc, e.created_at desc;
$$;

-- Whatever is not with a team member is with the admin, so the money left in
-- these rows adds up to collected minus spent.
create function public.public_holders()
returns table (name text, spent bigint, money_left bigint)
language sql stable security definer set search_path = ''
as $$
  select h.name, h.spent, h.money_left
  from (
    select
      0 as place,
      coalesce(string_agg(b.full_name, ', ' order by b.full_name) filter (where b.active), 'Admin') as name,
      coalesce(sum(b.spent), 0)::bigint as spent,
      (t.collected - t.spent - (
        select coalesce(sum(m.balance), 0)
        from public.manager_balances m where m.role = 'manager'
      ))::bigint as money_left
    from public.public_totals() t
    left join public.manager_balances b on b.role = 'admin'
    group by t.collected, t.spent
    union all
    select 1, m.full_name, m.spent::bigint, m.balance::bigint
    from public.manager_balances m
    where m.role = 'manager' and (m.spent <> 0 or m.balance <> 0)
  ) h
  order by h.place, h.name;
$$;

revoke all on function public.public_expenses(), public.public_holders() from public;
grant execute on function public.public_expenses(), public.public_holders()
  to anon, authenticated, service_role;

commit;

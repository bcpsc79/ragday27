-- The public expense page links each expense to its voucher (the receipt photo).

begin;

drop function public.public_expenses();
create function public.public_expenses()
returns table (id uuid, title text, category text, amount int, spent_on date, spent_by text, receipt_url text)
language sql stable security definer set search_path = ''
as $$
  select e.id, e.title, e.category, e.amount, e.spent_on, p.full_name, e.receipt_url
  from public.expenses e
  join public.profiles p on p.id = e.manager_id
  where e.status = 'approved'
  order by e.spent_on desc, e.created_at desc;
$$;

revoke all on function public.public_expenses() from public;
grant execute on function public.public_expenses()
  to anon, authenticated, service_role;

commit;

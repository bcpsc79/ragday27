-- The public expense page shows cash moved between team members. A transfer is
-- two rows; the receiving one names the sender in its note, so it is enough.
create function public.public_transfers()
returns table (id uuid, made_on timestamptz, from_name text, to_name text, amount int, note text)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.created_at,
    substring(a.note from '^Transfer from ([^:]*): '),
    -- A move between one person's own accounts says which account on both sides.
    p.full_name || case when a.note ~ '^Transfer from [^:]*\((admin|manager)\): '
      then case when p.role = 'admin' then ' (admin)' else ' (manager)' end
      else '' end,
    a.amount,
    regexp_replace(a.note, '^Transfer from [^:]*: (Transfer to [^:]*: )?', '')
  from public.allocations a
  join public.profiles p on p.id = a.manager_id
  where a.kind = 'transfer' and a.amount > 0 and a.confirmed_at is not null
  order by a.created_at desc, a.amount desc;
$$;

revoke all on function public.public_transfers() from public;
grant execute on function public.public_transfers() to anon, authenticated, service_role;

-- Supply desk. Staff hand out what each student ordered, and every phone sees
-- the same state.
--
-- * supplies: what has been handed out right now. The primary key makes a
--   double hand out impossible, whoever taps first wins.
-- * supply_events: every give and undo, in order. Phones ask for the events
--   after the last one they saw, so a delete reaches them too. It is also the
--   audit trail and the recent activity list.
-- * Nothing is readable or writable directly. All access goes through the
--   functions below, which check that the caller is active staff. Managers
--   cannot read registrations, so supply_roster() gives them only what the
--   desk needs: no phone numbers, no emails, no money.
--
-- Run once, as a whole, after the earlier migrations.

begin;

create table public.supplies (
  registration_id uuid not null references public.registrations (id) on delete cascade,
  -- A product id, or 'white-shirt'.
  item text not null check (item ~ '^[a-z][a-z0-9-]{0,29}$'),
  given_by uuid not null references public.profiles (id),
  given_at timestamptz not null default now(),
  -- True when an admin gave it to a student who had not paid.
  override boolean not null default false,
  primary key (registration_id, item)
);

create table public.supply_events (
  id bigint generated always as identity primary key,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  item text not null,
  action text not null check (action in ('give', 'undo')),
  staff_id uuid not null references public.profiles (id),
  at timestamptz not null default now(),
  override boolean not null default false
);
create index supply_events_registration on public.supply_events (registration_id);

alter table public.supplies enable row level security;
alter table public.supply_events enable row level security;
revoke all on public.supplies, public.supply_events from anon, authenticated;
grant all on public.supplies, public.supply_events to service_role;

-- Helpers ---------------------------------------------------------------------

-- What a student is owed: one line per ordered product, plus the girls' white
-- shirt. Sorted the way the order summary sorts them.
create function private.supply_lines(reg uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.line order by x.sort, x.item), '[]'::jsonb)
  from (
    select p.sort, i.product_id as item,
      jsonb_build_object(
        'item', i.product_id, 'name', p.name, 'qty', i.qty,
        'size', i.size, 'style', i.style
      ) as line
    from public.order_items i
    join public.products p on p.id = i.product_id
    where i.registration_id = reg
    union all
    select 0, 'white-shirt',
      jsonb_build_object(
        'item', 'white-shirt', 'name', 'White shirt', 'qty', 1,
        'size', r.white_shirt_size, 'style', null
      )
    from public.registrations r
    where r.id = reg and r.white_shirt_size is not null
  ) x;
$$;

-- Changes whenever anything the roster shows changes, so a phone knows when to
-- load it again. Cheap: one pass over a few hundred rows.
create function private.supply_stamp()
returns text
language sql stable security definer set search_path = ''
as $$
  select md5(
    coalesce(
      string_agg(
        r.id::text || r.payment_status || r.full_name || r.section || r.roll,
        ',' order by r.id
      ),
      ''
    ) || (select count(*)::text from public.order_items)
  )
  from public.registrations r
  where not r.legacy;
$$;

create function private.supply_event_json(event_id bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id, 'reg', e.registration_id, 'item', e.item, 'action', e.action,
    'by', p.full_name, 'at', e.at, 'override', e.override
  )
  from public.supply_events e
  join public.profiles p on p.id = e.staff_id
  where e.id = event_id;
$$;

-- Reading ---------------------------------------------------------------------

-- Everything the desk needs in one consistent snapshot. Rejected students are
-- left out, and so are old registrations that never had an order.
create function public.supply_roster()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'cursor', coalesce((select max(id) from public.supply_events), 0),
    'stamp', private.supply_stamp(),
    'students', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id, 'name', r.full_name, 'nickname', r.nickname,
          'section', r.section, 'roll', r.roll, 'student_id', r.student_id,
          'gender', r.gender, 'status', r.payment_status,
          'items', private.supply_lines(r.id)
        )
        order by r.section, r.roll::int
      )
      from public.registrations r
      where not r.legacy and r.payment_status <> 'rejected'
    ), '[]'::jsonb),
    'supplied', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'reg', s.registration_id, 'item', s.item, 'by', p.full_name,
          'at', s.given_at, 'override', s.override
        )
      )
      from public.supplies s
      join public.profiles p on p.id = s.given_by
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(private.supply_event_json(e.id) order by e.id desc)
      from (
        select id from public.supply_events order by id desc limit 30
      ) e
    ), '[]'::jsonb)
  );
end;
$$;

-- What happened after event number `after`. A GET, so it is cheap to repeat.
-- reset = true means the phone is too far behind or the roster changed and
-- must load the roster again.
create function public.supply_poll(after bigint default 0)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  latest bigint;
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select coalesce(max(id), 0) into latest from public.supply_events;
  return jsonb_build_object(
    'stamp', private.supply_stamp(),
    'reset', latest - after > 500,
    'events', case
      when latest - after > 500 then '[]'::jsonb
      else coalesce((
        select jsonb_agg(private.supply_event_json(e.id) order by e.id)
        from public.supply_events e
        where e.id > after
      ), '[]'::jsonb)
    end
  );
end;
$$;

-- Writing ---------------------------------------------------------------------

-- Event numbers are handed out when a row is inserted but only visible once the
-- transaction commits. Taking one lock for every write makes them commit in
-- order, so a phone that has seen event 8 has also seen event 7.
create function private.supply_lock()
returns void
language sql volatile
as $$
  select pg_advisory_xact_lock(hashtext('ragday27.supply'));
$$;

-- Gives one item. Never raises for an expected refusal: the answer says why.
--   ok, reason = 'missing' | 'not_ordered' | 'unpaid' | 'taken' (with by and at)
create function private.give_one(reg_id uuid, item_id text, allow_unpaid boolean)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  reg public.registrations;
  rows int;
  taken jsonb;
begin
  perform private.supply_lock();

  select * into reg from public.registrations
  where id = reg_id and not legacy;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'missing');
  end if;

  if not exists (
    select 1 from jsonb_array_elements(private.supply_lines(reg_id)) l
    where l ->> 'item' = item_id
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_ordered');
  end if;

  if reg.payment_status <> 'paid'
     and (reg.payment_status = 'rejected'
          or not (allow_unpaid and private.is_admin())) then
    return jsonb_build_object('ok', false, 'reason', 'unpaid');
  end if;

  insert into public.supplies (registration_id, item, given_by, override)
  values (reg_id, item_id, auth.uid(), reg.payment_status <> 'paid')
  on conflict do nothing;
  get diagnostics rows = row_count;

  if rows = 0 then
    select jsonb_build_object(
      'ok', false, 'reason', 'taken', 'by', p.full_name, 'at', s.given_at
    ) into taken
    from public.supplies s
    join public.profiles p on p.id = s.given_by
    where s.registration_id = reg_id and s.item = item_id;
    return taken;
  end if;

  insert into public.supply_events (registration_id, item, action, staff_id, override)
  values (reg_id, item_id, 'give', auth.uid(), reg.payment_status <> 'paid');
  return jsonb_build_object('ok', true);
end;
$$;

create function public.give_item(reg_id uuid, item_id text, allow_unpaid boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return private.give_one(reg_id, item_id, allow_unpaid);
end;
$$;

-- Gives everything that is still owed. Stops at the first refusal that is not
-- "already given", so one answer explains why.
create function public.give_all(reg_id uuid, allow_unpaid boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  line jsonb;
  answer jsonb;
  given int := 0;
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  for line in
    select l from jsonb_array_elements(private.supply_lines(reg_id)) l
  loop
    answer := private.give_one(reg_id, line ->> 'item', allow_unpaid);
    if (answer ->> 'ok')::boolean then
      given := given + 1;
    elsif answer ->> 'reason' <> 'taken' then
      return answer || jsonb_build_object('given', given);
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'given', given);
end;
$$;

create function public.undo_item(reg_id uuid, item_id text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  was_override boolean;
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform private.supply_lock();

  delete from public.supplies
  where registration_id = reg_id and item = item_id
  returning override into was_override;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'none');
  end if;

  insert into public.supply_events (registration_id, item, action, staff_id, override)
  values (reg_id, item_id, 'undo', auth.uid(), was_override);
  return jsonb_build_object('ok', true);
end;
$$;

-- Permissions -------------------------------------------------------------------

revoke all on function
  private.supply_lines(uuid), private.supply_stamp(),
  private.supply_event_json(bigint), private.supply_lock(),
  private.give_one(uuid, text, boolean)
  from public, anon;
grant execute on function
  private.supply_lines(uuid), private.supply_stamp(),
  private.supply_event_json(bigint), private.supply_lock(),
  private.give_one(uuid, text, boolean)
  to authenticated, service_role;

revoke all on function
  public.supply_roster(), public.supply_poll(bigint),
  public.give_item(uuid, text, boolean), public.give_all(uuid, boolean),
  public.undo_item(uuid, text)
  from public, anon;
grant execute on function
  public.supply_roster(), public.supply_poll(bigint),
  public.give_item(uuid, text, boolean), public.give_all(uuid, boolean),
  public.undo_item(uuid, text)
  to authenticated, service_role;

commit;

-- Orders. A registration now carries gender, ID number, food choice, the girls'
-- white shirt, and a list of extras. The server decides every price.
--
-- * products: what can be ordered. Anyone reads active ones, only admin writes.
-- * settings: gains the food share and the white shirt price, so admin changes
--   them without a deploy. settings.fee is now the base fee, food included.
-- * registrations: gains the new columns. Old rows stay as they are and are
--   marked legacy: they have no gender, ID number or order, and keep their
--   single shirt_size. Nothing about paid history is touched.
-- * order_items: one row per product ordered, with the price copied at order
--   time so later price changes never alter an old order.
-- * place_order(): the only way to register. It validates everything, works out
--   the total itself, and saves the registration and its items in one
--   transaction. Direct inserts into registrations are no longer allowed.
--
-- Run once, as a whole, after the earlier migrations.

begin;

-- Settings ------------------------------------------------------------------

alter table public.settings
  add column food_share int not null default 200
    check (food_share between 0 and 1000000),
  add column white_shirt_price int not null default 250
    check (white_shirt_price between 0 and 1000000),
  add constraint settings_food_within_fee check (fee = 0 or food_share <= fee);

grant update (food_share, white_shirt_price) on public.settings to authenticated;

-- Products ------------------------------------------------------------------

create table public.products (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{0,29}$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  price int not null check (price between 0 and 100000),
  for_boys boolean not null default true,
  for_girls boolean not null default true,
  -- Sizes are always S, M, L, XL, XXL.
  sized boolean not null default false,
  -- Empty means the product has no styles.
  styles text[] not null default '{}' check (cardinality(styles) <= 10),
  active boolean not null default true,
  sort int not null default 0,
  check (for_boys or for_girls)
);

insert into public.products (id, name, price, for_boys, for_girls, sized, styles, sort)
values
  ('tshirt', 'T-shirt', 450, true, true, true, array['Drop Shoulder', 'Polo T-shirt'], 1),
  ('bag', 'Bag', 600, true, true, false, '{}', 2),
  ('keyring', 'Key ring', 35, true, true, false, '{}', 3),
  ('cap', 'Cap', 100, true, true, false, '{}', 4),
  ('plain', 'Plain T-shirt', 100, true, false, true, '{}', 5);

alter table public.products enable row level security;

create policy "anyone reads active products" on public.products
  for select to anon using (active);
create policy "authenticated read products, admin sees all" on public.products
  for select to authenticated using (active or (select private.is_admin()));
create policy "admin adds products" on public.products
  for insert to authenticated with check ((select private.is_admin()));
create policy "admin changes products" on public.products
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin removes products" on public.products
  for delete to authenticated using ((select private.is_admin()));

revoke all on public.products from anon, authenticated;
grant all on public.products to service_role;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- Registrations ---------------------------------------------------------------

-- Every row that exists now was made before orders. It keeps its shirt_size and
-- has no order. New rows can never be legacy (place_order never sets it).
alter table public.registrations
  add column legacy boolean not null default false,
  add column gender text check (gender in ('boy', 'girl')),
  -- Six digits, leading zeros kept, so text and not a number.
  add column student_id text check (student_id ~ '^[0-9]{6}$'),
  add column food boolean,
  add column white_shirt_size text check (white_shirt_size in ('S', 'M', 'L', 'XL', 'XXL')),
  -- What was charged at order time: base fee after the food choice, the white
  -- shirt, and the total with extras. Later setting changes don't touch these.
  add column fee_due int check (fee_due >= 0),
  add column white_shirt_price int check (white_shirt_price >= 0),
  add column total_due int check (total_due between 1 and 1000000);

update public.registrations set legacy = true;

alter table public.registrations alter column shirt_size drop not null;

alter table public.registrations
  add constraint registrations_order_complete check (
    legacy or (
      gender is not null and student_id is not null and food is not null
      and fee_due is not null and total_due is not null
    )
  ),
  -- Girls wear the white shirt and must give a size. Boys have none.
  add constraint registrations_white_shirt check (
    case gender
      when 'girl' then (white_shirt_size is not null and white_shirt_price is not null)
      when 'boy' then (white_shirt_size is null and white_shirt_price is null)
      else true
    end
  ),
  add constraint registrations_total_covers_fee check (
    total_due is null or total_due >= fee_due
  ),
  -- The old single size is only for legacy rows.
  add constraint registrations_no_new_shirt_size check (legacy or shirt_size is null);

-- An ID number belongs to one student. Section plus roll stays unique too.
create unique index registrations_id_number
  on public.registrations (student_id) where student_id is not null;

-- Order lines ------------------------------------------------------------------

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations (id) on delete cascade,
  product_id text not null references public.products (id),
  style text check (char_length(style) <= 40),
  size text check (size in ('S', 'M', 'L', 'XL', 'XXL')),
  qty int not null check (qty between 1 and 50),
  -- Copied from products at order time.
  unit_price int not null check (unit_price >= 0),
  unique (registration_id, product_id)
);
create index order_items_product on public.order_items (product_id);

alter table public.order_items enable row level security;

-- No insert policy: lines are written only by place_order().
create policy "admin reads order items" on public.order_items
  for select to authenticated using ((select private.is_admin()));
create policy "admin removes order items" on public.order_items
  for delete to authenticated using ((select private.is_admin()));

revoke all on public.order_items from anon, authenticated;
grant all on public.order_items to service_role;
grant select, delete on public.order_items to authenticated;

-- Registering -------------------------------------------------------------------

-- place_order() replaces direct inserts. Nobody can write a registration, or
-- its total, except through the checks below.
drop policy "anyone registers" on public.registrations;
revoke insert (full_name, nickname, section, roll, phone, email, shirt_size,
  bkash_number, payment_ref, payment_method, pay_to)
  on public.registrations from anon, authenticated;

-- The order of one registration, as the emails and the admin see it.
create function private.order_json(reg uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'gender', r.gender,
    'food', r.food,
    'fee', r.fee_due,
    'white_shirt_size', r.white_shirt_size,
    'white_shirt_price', r.white_shirt_price,
    'total', r.total_due,
    'lines', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'name', p.name, 'style', i.style, 'size', i.size,
          'qty', i.qty, 'unit_price', i.unit_price
        ) order by p.sort, p.name
      )
      from public.order_items i
      join public.products p on p.id = i.product_id
      where i.registration_id = r.id
    ), '[]'::jsonb)
  )
  from public.registrations r
  where r.id = reg;
$$;
revoke all on function private.order_json(uuid) from public;

-- The order, for an admin or for the person the student chose to pay in cash.
create function public.registration_order(registration uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.is_admin() and not exists (
    select 1 from public.registrations r
    where r.id = registration
      and (r.pay_to = auth.uid() or r.paid_by = auth.uid())
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return private.order_json(registration);
end;
$$;
revoke all on function public.registration_order(uuid) from public, anon;
grant execute on function public.registration_order(uuid) to authenticated;

-- Saves a registration and its items, or nothing. Errors start with a code the
-- site reads: registration_closed, order_invalid, order_total_changed.
--
-- p_items is an array of {product, style, size, qty}. p_expected is the total
-- the student was shown. If the server works out something else, nothing is
-- saved and the real total comes back in the error.
create function public.place_order(
  p_full_name text,
  p_section text,
  p_roll text,
  p_student_id text,
  p_gender text,
  p_phone text,
  p_email text,
  p_food boolean,
  p_white_shirt_size text,
  p_payment_method text,
  p_bkash_number text,
  p_payment_ref text,
  p_pay_to uuid,
  p_items jsonb,
  p_expected int
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s record;
  item jsonb;
  prod record;
  clean jsonb := '[]'::jsonb;
  seen text[] := '{}';
  v_fee int;
  v_shirt int;
  v_extras int := 0;
  v_total int;
  v_qty int;
  v_style text;
  v_size text;
  reg uuid;
begin
  select * into s from public.settings where id = 1;
  if s.fee <= 0 or s.bkash_number = '' then
    raise exception 'registration_closed';
  end if;

  if p_gender is null or p_gender not in ('boy', 'girl') then
    raise exception 'order_invalid: gender';
  end if;
  if p_student_id is null or p_student_id !~ '^[0-9]{6}$' then
    raise exception 'order_invalid: student_id';
  end if;
  if p_food is null then
    raise exception 'order_invalid: food';
  end if;

  -- Girls wear the white shirt and must pick a size. Boys have none.
  if p_gender = 'girl' then
    if p_white_shirt_size is null
      or p_white_shirt_size not in ('S', 'M', 'L', 'XL', 'XXL') then
      raise exception 'order_invalid: white_shirt_size';
    end if;
    v_shirt := s.white_shirt_price;
  else
    if p_white_shirt_size is not null then
      raise exception 'order_invalid: white_shirt_size';
    end if;
    v_shirt := null;
  end if;

  v_fee := s.fee - case when p_food then 0 else s.food_share end;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) > 20 then
    raise exception 'order_invalid: items';
  end if;

  for item in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) <> 'object' then
      raise exception 'order_invalid: items';
    end if;
    if coalesce(item->>'qty', '') !~ '^[0-9]{1,3}$' then
      raise exception 'order_invalid: qty';
    end if;
    v_qty := (item->>'qty')::int;
    if v_qty < 1 or v_qty > 50 then
      raise exception 'order_invalid: qty';
    end if;

    select * into prod from public.products
    where id = item->>'product' and active;
    if not found then
      raise exception 'order_invalid: product';
    end if;
    if prod.id = any (seen) then
      raise exception 'order_invalid: duplicate product';
    end if;
    seen := seen || prod.id;
    if not (case when p_gender = 'boy' then prod.for_boys else prod.for_girls end) then
      raise exception 'order_invalid: product not for %', p_gender;
    end if;

    v_size := nullif(btrim(item->>'size'), '');
    if prod.sized then
      if v_size is null or v_size not in ('S', 'M', 'L', 'XL', 'XXL') then
        raise exception 'order_invalid: size';
      end if;
    elsif v_size is not null then
      raise exception 'order_invalid: size';
    end if;

    v_style := nullif(btrim(item->>'style'), '');
    if cardinality(prod.styles) > 0 then
      if v_style is null or not (v_style = any (prod.styles)) then
        raise exception 'order_invalid: style';
      end if;
    elsif v_style is not null then
      raise exception 'order_invalid: style';
    end if;

    v_extras := v_extras + v_qty * prod.price;
    clean := clean || jsonb_build_object(
      'product', prod.id, 'style', v_style, 'size', v_size,
      'qty', v_qty, 'price', prod.price
    );
  end loop;

  v_total := v_fee + coalesce(v_shirt, 0) + v_extras;
  if p_expected is distinct from v_total then
    raise exception 'order_total_changed:%', v_total;
  end if;

  if p_payment_method = 'bkash' then
    if p_bkash_number is null or p_pay_to is not null then
      raise exception 'order_invalid: payment';
    end if;
  elsif p_payment_method = 'cash' then
    if p_bkash_number is not null or p_payment_ref is not null
      or p_pay_to is null
      or p_pay_to not in (select c.id from public.cash_collectors() c) then
      raise exception 'order_invalid: payment';
    end if;
  else
    raise exception 'order_invalid: payment';
  end if;

  insert into public.registrations (
    full_name, section, roll, student_id, gender, phone, email,
    food, white_shirt_size, fee_due, white_shirt_price, total_due,
    payment_method, payment_status, bkash_number, payment_ref, pay_to
  ) values (
    btrim(p_full_name), btrim(p_section), btrim(p_roll), p_student_id,
    p_gender, p_phone, btrim(p_email),
    p_food, p_white_shirt_size, v_fee, v_shirt, v_total,
    p_payment_method,
    case p_payment_method when 'cash' then 'unpaid' else 'submitted' end,
    p_bkash_number, nullif(btrim(p_payment_ref), ''), p_pay_to
  ) returning id into reg;

  insert into public.order_items (registration_id, product_id, style, size, qty, unit_price)
  select reg, c.product, c.style, c.size, c.qty, c.price
  from jsonb_to_recordset(clean)
    as c(product text, style text, size text, qty int, price int);

  return private.order_json(reg);
end;
$$;
revoke all on function public.place_order(text, text, text, text, text, text,
  text, boolean, text, text, text, text, uuid, jsonb, int) from public;
grant execute on function public.place_order(text, text, text, text, text, text,
  text, boolean, text, text, text, text, uuid, jsonb, int)
  to anon, authenticated, service_role;

-- Cash --------------------------------------------------------------------------

-- A cash payment is for exactly what the student owes. Old rows owe the old fee.
drop function public.cash_waiting();
create function public.cash_waiting()
returns table (id uuid, full_name text, section text, roll text, total_due int)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.full_name, r.section, r.roll,
    coalesce(r.total_due, (select s.fee from public.settings s where s.id = 1))
  from public.registrations r
  where private.is_staff() and r.pay_to = auth.uid()
    and r.payment_method = 'cash' and r.payment_status = 'unpaid'
  order by r.section, r.roll::int;
$$;

drop function public.receive_cash(uuid);
create function public.receive_cash(registration uuid)
returns table (id uuid, full_name text, email text, total_due int)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    update public.registrations r
    set payment_status = 'paid', payment_note = '',
      paid_amount = coalesce(r.total_due, s.fee),
      paid_at = now(), paid_by = auth.uid()
    from public.settings s
    where r.id = registration and r.pay_to = auth.uid() and s.fee > 0
      and r.payment_method = 'cash' and r.payment_status = 'unpaid'
    returning r.id, r.full_name, r.email, r.total_due;
end;
$$;

revoke all on function public.cash_waiting(), public.receive_cash(uuid)
  from public, anon;
grant execute on function public.cash_waiting(), public.receive_cash(uuid)
  to authenticated;

-- Production summary -------------------------------------------------------------

-- What to order from the printer: pieces per product, style and size, and the
-- white shirts per size. Rejected registrations are left out. security_invoker
-- keeps the admin-only row policies in force.
create view public.order_summary with (security_invoker = true) as
select
  p.id as product_id,
  p.name,
  p.sort,
  i.style,
  i.size,
  sum(i.qty)::int as pieces,
  coalesce(sum(i.qty) filter (where r.payment_status = 'paid'), 0)::int as pieces_paid,
  count(*)::int as students
from public.order_items i
join public.registrations r on r.id = i.registration_id
join public.products p on p.id = i.product_id
where r.payment_status <> 'rejected'
group by p.id, p.name, p.sort, i.style, i.size
union all
select
  'white-shirt', 'White shirt', 0, null::text, r.white_shirt_size,
  count(*)::int,
  (count(*) filter (where r.payment_status = 'paid'))::int,
  count(*)::int
from public.registrations r
where r.white_shirt_size is not null and r.payment_status <> 'rejected'
group by r.white_shirt_size;

create view public.production_totals with (security_invoker = true) as
select
  (count(*) filter (where not legacy))::int as orders,
  (count(*) filter (where legacy))::int as legacy,
  (count(*) filter (where food))::int as food_yes,
  (count(*) filter (where food is false))::int as food_no,
  coalesce(sum(total_due), 0)::int as expected,
  coalesce(sum(paid_amount), 0)::int as paid
from public.registrations
where payment_status <> 'rejected';

revoke all on public.order_summary, public.production_totals
  from anon, authenticated;
grant all on public.order_summary, public.production_totals to service_role;
grant select on public.order_summary, public.production_totals to authenticated;

commit;

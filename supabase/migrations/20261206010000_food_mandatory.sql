-- Food is compulsory, so there is no food choice and no food share.
--
-- Follows 20261206000000_orders.sql. Run once, as a whole, after it. Dropping
-- the food columns also drops any "food no" answer given while that choice
-- existed; the fee and total already saved on each registration are kept.
-- The key ring is now 30 taka (new orders only: old lines keep their price).

begin;

update public.products set price = 30 where id = 'keyring' and price = 35;

-- The summary view reads registrations.food, so it goes first.
drop view public.production_totals;

alter table public.settings drop column food_share;  -- also drops its constraints
alter table public.registrations drop column food;   -- also drops registrations_order_complete

alter table public.registrations
  add constraint registrations_order_complete check (
    legacy or (
      gender is not null and student_id is not null
      and fee_due is not null and total_due is not null
    )
  );

create or replace function private.order_json(reg uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'gender', r.gender,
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

drop function public.place_order(text, text, text, text, text, text, text,
  boolean, text, text, text, text, uuid, jsonb, int);

create function public.place_order(
  p_full_name text,
  p_section text,
  p_roll text,
  p_student_id text,
  p_gender text,
  p_phone text,
  p_email text,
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

  -- Food is compulsory and already in the fee.
  v_fee := s.fee;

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
    white_shirt_size, fee_due, white_shirt_price, total_due,
    payment_method, payment_status, bkash_number, payment_ref, pay_to
  ) values (
    btrim(p_full_name), btrim(p_section), btrim(p_roll), p_student_id,
    p_gender, p_phone, btrim(p_email),
    p_white_shirt_size, v_fee, v_shirt, v_total,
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
  text, text, text, text, text, uuid, jsonb, int) from public;
grant execute on function public.place_order(text, text, text, text, text, text,
  text, text, text, text, text, uuid, jsonb, int)
  to anon, authenticated, service_role;


create view public.production_totals with (security_invoker = true) as
select
  (count(*) filter (where not legacy))::int as orders,
  (count(*) filter (where legacy))::int as legacy,
  coalesce(sum(total_due), 0)::int as expected,
  coalesce(sum(paid_amount), 0)::int as paid
from public.registrations
where payment_status <> 'rejected';

revoke all on public.production_totals from anon, authenticated;
grant all on public.production_totals to service_role;
grant select on public.production_totals to authenticated;

commit;

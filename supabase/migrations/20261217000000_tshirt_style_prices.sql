-- Split the single 'tshirt' product (Drop Shoulder + Polo T-shirt as styles at
-- one price) into two separate product rows, each with its own price.
--
-- Drop Shoulder T-shirt: 430 tk
-- Polo T-shirt:          380 tk
--
-- Existing order_items rows are re-pointed from 'tshirt' to the new product id
-- based on their style column. The unit_price already on each row is not changed
-- (it records what was charged at order time). No supplies exist for 'tshirt' yet
-- so the supplies and supply_events tables need no changes.
--
-- Run after 20261206050000_supply.sql.

begin;

-- Make room in sort order: shift every product at sort >= 2 up by one so the two
-- new rows can sit at sort 1 and 2 without colliding with Bag (was 2, now 3).
update public.products
set sort = sort + 1
where sort >= 2 and id <> 'tshirt';

-- Insert Drop Shoulder T-shirt, inheriting active/image from the old tshirt row.
insert into public.products (id, name, price, for_boys, for_girls, sized, styles, active, sort, image_url)
select
  'tshirt-drop',
  'Drop Shoulder T-shirt',
  430,
  for_boys, for_girls, sized,
  '{}'::text[],
  active,
  sort,       -- same sort as old tshirt (1)
  image_url
from public.products where id = 'tshirt';

-- Insert Polo T-shirt right after.
insert into public.products (id, name, price, for_boys, for_girls, sized, styles, active, sort, image_url)
select
  'tshirt-polo',
  'Polo T-shirt',
  380,
  for_boys, for_girls, sized,
  '{}'::text[],
  active,
  sort + 1,   -- one below Drop Shoulder (2)
  image_url
from public.products where id = 'tshirt';

-- Re-point existing order_items. Style becomes null because the new products
-- have no styles array — the product name carries the distinction instead.
update public.order_items
set product_id = 'tshirt-drop', style = null
where product_id = 'tshirt' and style = 'Drop Shoulder';

update public.order_items
set product_id = 'tshirt-polo', style = null
where product_id = 'tshirt' and style = 'Polo T-shirt';

-- Guard: if any order_items row still references 'tshirt', an unexpected style
-- was present and the migration should not continue.
do $$
begin
  if exists (select 1 from public.order_items where product_id = 'tshirt') then
    raise exception 'tshirt_split_failed: order_items rows still reference ''tshirt''. Check for unexpected style values.';
  end if;
end;
$$;

-- FK is now clear — remove the old product.
delete from public.products where id = 'tshirt';

commit;

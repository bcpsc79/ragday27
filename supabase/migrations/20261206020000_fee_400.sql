-- Base fee, food included, goes from 390 to 400 taka. A girl pays 400 plus the
-- 250 white shirt, so 650 before extras. Only changes a fee still at 390, so a
-- value the admin already set by hand is left alone. Orders already placed keep
-- the fee they were made at. Run after 20261206010000_food_mandatory.sql.

begin;

update public.settings set fee = 390 + 10 where fee = 390;

commit;

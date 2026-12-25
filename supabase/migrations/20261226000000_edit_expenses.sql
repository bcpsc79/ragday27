-- The admin can fix a saved expense and add its voucher later. The policy
-- "admin voids expenses" already limits updates to admins and to expenses that
-- are not voided.
grant update (title, category, amount, spent_on, receipt_url)
  on public.expenses to authenticated;

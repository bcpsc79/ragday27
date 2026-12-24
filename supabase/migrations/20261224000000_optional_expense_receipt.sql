-- Some shops give no voucher, so a receipt photo is optional. Requiring one led
-- to the same image being attached to unrelated expenses.
drop policy "staff add expenses with a receipt" on public.expenses;
create policy "staff add expenses" on public.expenses
  for insert to authenticated
  with check (
    (select private.is_admin())
    or ((select private.is_staff()) and manager_id = (select auth.uid()))
  );

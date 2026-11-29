-- Payment is part of registering: nothing is saved without a paying number, and
-- registration stays closed until the fee and receiving bKash number are set.

begin;

alter policy "anyone registers" on public.registrations
  with check (
    payment_status = 'submitted'
    and paid_amount is null
    and registrations.bkash_number is not null
    and exists (
      select 1 from public.settings s
      where s.fee > 0 and s.bkash_number <> ''
    )
  );

commit;

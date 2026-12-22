-- A student can be marked paid (so items can be handed out) while the money is
-- still to be collected. Zero lets the supply desk show the full amount as owed.
alter table public.registrations
  drop constraint registrations_paid_amount_check,
  add constraint registrations_paid_amount_check
    check (paid_amount between 0 and 1000000);

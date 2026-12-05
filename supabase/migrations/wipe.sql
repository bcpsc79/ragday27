
begin;

truncate table
  public.order_items,
  public.registrations,
  public.allocations,
  public.expenses;

commit;
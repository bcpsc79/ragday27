
begin;

truncate table
  public.supply_events,
  public.supplies,
  public.order_items,
  public.registrations,
  public.allocations,
  public.expenses;

commit;
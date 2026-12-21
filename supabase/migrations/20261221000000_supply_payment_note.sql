-- The supply desk shows each student's payment note, so an admin sees
-- instructions such as a refund owed while handing over the products.
create or replace function public.supply_roster()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'cursor', coalesce((select max(id) from public.supply_events), 0),
    'stamp', private.supply_stamp(),
    'students', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id, 'name', r.full_name, 'nickname', r.nickname,
          'section', r.section, 'roll', r.roll, 'student_id', r.student_id,
          'gender', r.gender, 'status', r.payment_status,
          'paid_amount', r.paid_amount, 'total_due', r.total_due,
          'payment_method', r.payment_method,
          'payment_note', r.payment_note,
          'items', private.supply_lines(r.id)
        )
        order by r.section, r.roll::int
      )
      from public.registrations r
      where not r.legacy and r.payment_status <> 'rejected'
    ), '[]'::jsonb),
    'supplied', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'reg', s.registration_id, 'item', s.item, 'by', p.full_name,
          'at', s.given_at, 'override', s.override
        )
      )
      from public.supplies s
      join public.profiles p on p.id = s.given_by
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(private.supply_event_json(e.id) order by e.id desc)
      from (
        select id from public.supply_events order by id desc limit 30
      ) e
    ), '[]'::jsonb)
  );
end;
$$;

-- A girl can be exempted from the white shirt (size and price both empty).
-- place_order() still requires a size for every new girl's order; this only
-- lets an admin remove the shirt from an existing registration.

begin;

alter table public.registrations drop constraint registrations_white_shirt;
alter table public.registrations
  add constraint registrations_white_shirt check (
    case gender
      when 'girl' then (white_shirt_size is null) = (white_shirt_price is null)
      when 'boy' then (white_shirt_size is null and white_shirt_price is null)
      else true
    end
  );

commit;

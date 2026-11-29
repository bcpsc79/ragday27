-- The homepage "Meet the Crew" section: the name and picture of every account
-- that is switched on. Nothing else from the profile is public.

begin;

create function public.public_crew()
returns table (name text, photo text)
language sql stable security definer set search_path = ''
as $$
  select p.full_name, p.avatar_url
  from public.profiles p
  where p.active
  -- People with a picture come first.
  order by p.avatar_url is null, p.full_name;
$$;

revoke all on function public.public_crew() from public;
grant execute on function public.public_crew() to anon, authenticated, service_role;

commit;

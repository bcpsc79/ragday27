-- Ended logins are kept, so that an ID number logging in again and again shows.

begin;

alter table public.student_sessions add column ended_at timestamptz;
grant update on public.student_sessions to service_role;

commit;

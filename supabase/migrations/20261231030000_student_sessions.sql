-- One row for each device a student is logged in on, so an ID number cannot be
-- used on any number of them at once.

begin;

create table public.student_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id text not null,
  device text not null default '',
  created_at timestamptz not null default now()
);

create index student_sessions_student on public.student_sessions (student_id, created_at desc);

alter table public.student_sessions enable row level security;
revoke all on public.student_sessions from anon, authenticated;
grant select, insert, delete on public.student_sessions to service_role;

commit;

-- Roll numbers may repeat within a section. student_id stays unique.
drop index public.registrations_student;
create index registrations_section_roll on public.registrations (lower(btrim(section)), roll);

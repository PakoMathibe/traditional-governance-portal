create table if not exists makgotla.application_case_assignments (
  id uuid primary key default gen_random_uuid(),
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
  service_type text not null check (service_type in ('proof_of_residence','land_application','community_registration')),
  application_id uuid not null,
  assignee_user_id uuid not null references auth.users(id) on delete restrict,
  assigned_by uuid not null references auth.users(id) on delete restrict,
  assignment_status text not null default 'active' check (assignment_status in ('active','reassigned','released')),
  due_date date,
  assignment_reason text not null,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint application_case_assignments_end_state_check
    check ((assignment_status = 'active' and ended_at is null) or (assignment_status <> 'active' and ended_at is not null))
);

create unique index if not exists application_case_assignments_one_active_idx
  on makgotla.application_case_assignments(authority_id, service_type, application_id)
  where assignment_status = 'active';
create index if not exists application_case_assignments_assignee_idx
  on makgotla.application_case_assignments(authority_id, assignee_user_id, assignment_status, due_date);
create index if not exists application_case_assignments_case_idx
  on makgotla.application_case_assignments(authority_id, service_type, application_id, assigned_at desc);

create table if not exists makgotla.application_case_assignment_events (
  id bigint generated always as identity primary key,
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
  assignment_id uuid not null references makgotla.application_case_assignments(id) on delete restrict,
  service_type text not null check (service_type in ('proof_of_residence','land_application','community_registration')),
  application_id uuid not null,
  event_type text not null check (event_type in ('assigned','reassigned','released')),
  previous_assignee_user_id uuid references auth.users(id) on delete restrict,
  new_assignee_user_id uuid references auth.users(id) on delete restrict,
  previous_due_date date,
  new_due_date date,
  reason text not null,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  occurred_at timestamptz not null default now()
);
create index if not exists application_case_assignment_events_case_idx
  on makgotla.application_case_assignment_events(authority_id, service_type, application_id, occurred_at desc);

alter table makgotla.application_case_assignments enable row level security;
alter table makgotla.application_case_assignment_events enable row level security;
revoke all on makgotla.application_case_assignments from public, anon, authenticated;
revoke all on makgotla.application_case_assignment_events from public, anon, authenticated;
grant all on makgotla.application_case_assignments to service_role;
grant all on makgotla.application_case_assignment_events to service_role;
grant usage, select on sequence makgotla.application_case_assignment_events_id_seq to service_role;
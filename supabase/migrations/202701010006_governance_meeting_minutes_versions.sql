create table if not exists makgotla.governance_meeting_minutes_versions (
 id uuid primary key default gen_random_uuid(), authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 meeting_id uuid not null references makgotla.governance_meetings(id) on delete restrict, version_number integer not null check(version_number>0),
 minutes_text text not null check(char_length(btrim(minutes_text)) between 2 and 30000),
 version_status text not null default 'draft' check(version_status in ('draft','submitted','approved','rejected')),
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 submitted_by uuid references auth.users(id) on delete set null, submitted_at timestamptz,
 decided_by uuid references auth.users(id) on delete set null, decided_at timestamptz,
 decision_notes text check(decision_notes is null or char_length(decision_notes)<=4000),
 unique(meeting_id,version_number), unique(id,authority_id),
 check((version_status='submitted')=(submitted_at is not null)),
 check((version_status in ('approved','rejected'))=(decided_at is not null))
);
create index if not exists governance_meeting_minutes_versions_authority_idx on makgotla.governance_meeting_minutes_versions(authority_id,meeting_id,version_number desc);
alter table makgotla.governance_meeting_minutes_versions enable row level security;
drop policy if exists governance_meeting_minutes_versions_admin_select on makgotla.governance_meeting_minutes_versions;
create policy governance_meeting_minutes_versions_admin_select on makgotla.governance_meeting_minutes_versions for select to authenticated using(private.has_authority_admin_access(authority_id));
drop policy if exists governance_meeting_minutes_versions_admin_insert on makgotla.governance_meeting_minutes_versions;
create policy governance_meeting_minutes_versions_admin_insert on makgotla.governance_meeting_minutes_versions for insert to authenticated with check(private.has_authority_admin_access(authority_id) and created_by=(select auth.uid()));
drop policy if exists governance_meeting_minutes_versions_admin_update on makgotla.governance_meeting_minutes_versions;
create policy governance_meeting_minutes_versions_admin_update on makgotla.governance_meeting_minutes_versions for update to authenticated using(private.has_authority_admin_access(authority_id)) with check(private.has_authority_admin_access(authority_id));
grant select,insert,update on makgotla.governance_meeting_minutes_versions to authenticated;
insert into makgotla.governance_meeting_minutes_versions(authority_id,meeting_id,version_number,minutes_text,version_status,created_by)
select authority_id,id,1,minutes,'draft',created_by from makgotla.governance_meetings where minutes is not null and char_length(btrim(minutes))>=2 on conflict(meeting_id,version_number) do nothing;
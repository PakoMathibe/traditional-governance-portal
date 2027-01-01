create table if not exists makgotla.workforce_employment_records (
  id uuid primary key default gen_random_uuid(),
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
  person_id uuid not null references makgotla.people(id) on delete restrict,
  employee_number text not null,
  job_title text not null,
  employment_type text not null check (employment_type in ('permanent','fixed_term','temporary','contractor','intern')),
  department_unit_id uuid references makgotla.governance_units(id) on delete restrict,
  reports_to_person_id uuid references makgotla.people(id) on delete restrict,
  employment_status text not null default 'pending' check (employment_status in ('pending','active','on_leave','suspended','ended')),
  start_date date not null,
  end_date date,
  contract_reference text,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workforce_employment_employee_number_length check (char_length(trim(employee_number)) between 2 and 64),
  constraint workforce_employment_job_title_length check (char_length(trim(job_title)) between 2 and 160),
  constraint workforce_employment_dates check (end_date is null or end_date >= start_date),
  constraint workforce_employment_not_self_reporting check (reports_to_person_id is null or reports_to_person_id <> person_id),
  constraint workforce_employment_contract_reference_length check (contract_reference is null or char_length(contract_reference) <= 120),
  constraint workforce_employment_notes_length check (notes is null or char_length(notes) <= 2000),
  constraint workforce_employment_one_profile_per_person unique (authority_id, person_id),
  constraint workforce_employment_employee_number_unique unique (authority_id, employee_number)
);
create index if not exists workforce_employment_records_register_idx on makgotla.workforce_employment_records(authority_id, employment_status, created_at desc);
create index if not exists workforce_employment_records_unit_idx on makgotla.workforce_employment_records(authority_id, department_unit_id);
create index if not exists workforce_employment_records_manager_idx on makgotla.workforce_employment_records(authority_id, reports_to_person_id);
create table if not exists makgotla.workforce_employment_events (
  id bigint generated always as identity primary key,
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
  employment_record_id uuid not null references makgotla.workforce_employment_records(id) on delete restrict,
  event_type text not null check (event_type in ('created','details_updated','status_changed')),
  previous_status text,
  new_status text not null,
  reason text not null check (char_length(trim(reason)) between 3 and 1000),
  change_payload jsonb not null default '{}'::jsonb,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  occurred_at timestamptz not null default now()
);
create index if not exists workforce_employment_events_record_idx on makgotla.workforce_employment_events(authority_id, employment_record_id, occurred_at desc);
alter table makgotla.workforce_employment_records enable row level security;
alter table makgotla.workforce_employment_events enable row level security;
create policy workforce_employment_records_admin_select on makgotla.workforce_employment_records for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy workforce_employment_records_admin_insert on makgotla.workforce_employment_records for insert to authenticated with check (private.has_authority_admin_access(authority_id));
create policy workforce_employment_records_admin_update on makgotla.workforce_employment_records for update to authenticated using (private.has_authority_admin_access(authority_id)) with check (private.has_authority_admin_access(authority_id));
create policy workforce_employment_events_admin_select on makgotla.workforce_employment_events for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy workforce_employment_events_admin_insert on makgotla.workforce_employment_events for insert to authenticated with check (private.has_authority_admin_access(authority_id));
revoke all on makgotla.workforce_employment_records from public, anon;
revoke all on makgotla.workforce_employment_events from public, anon;
grant select, insert, update on makgotla.workforce_employment_records to authenticated;
grant select, insert on makgotla.workforce_employment_events to authenticated;
grant all on makgotla.workforce_employment_records to service_role;
grant all on makgotla.workforce_employment_events to service_role;
grant usage, select on sequence makgotla.workforce_employment_events_id_seq to authenticated, service_role;
create or replace function makgotla.create_workforce_employment(
 p_authority_id uuid,p_person_id uuid,p_employee_number text,p_job_title text,p_employment_type text,
 p_department_unit_id uuid,p_reports_to_person_id uuid,p_start_date date,p_end_date date,
 p_contract_reference text,p_notes text,p_reason text
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_id uuid;
begin
 if v_actor is null or not private.has_authority_admin_access(p_authority_id) then raise exception 'Authority administrator access required'; end if;
 if p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 then raise exception 'A reason is required'; end if;
 if p_employment_type is null or p_employment_type not in ('permanent','fixed_term','temporary','contractor','intern')
 or p_employee_number is null or char_length(trim(p_employee_number)) not between 2 and 64
 or p_job_title is null or char_length(trim(p_job_title)) not between 2 and 160
 or p_start_date is null or (p_end_date is not null and p_end_date<p_start_date)
 or (p_contract_reference is not null and char_length(p_contract_reference)>120)
 or (p_notes is not null and char_length(p_notes)>2000) then raise exception 'Invalid workforce details'; end if;
 if not exists(select 1 from makgotla.people p where p.id=p_person_id and p.authority_id=p_authority_id and p.person_status='active') then raise exception 'Person must be active and belong to this authority'; end if;
 if p_department_unit_id is not null and not exists(select 1 from makgotla.governance_units u where u.id=p_department_unit_id and u.authority_id=p_authority_id and u.status='active') then raise exception 'Department must be an active unit in this authority'; end if;
 if p_reports_to_person_id is not null and not exists(select 1 from makgotla.workforce_employment_records m where m.authority_id=p_authority_id and m.person_id=p_reports_to_person_id and m.employment_status='active') then raise exception 'Reporting manager must be an active employee in this authority'; end if;
 insert into makgotla.workforce_employment_records(authority_id,person_id,employee_number,job_title,employment_type,department_unit_id,reports_to_person_id,employment_status,start_date,end_date,contract_reference,notes,created_by,updated_by)
 values(p_authority_id,p_person_id,trim(p_employee_number),trim(p_job_title),p_employment_type,p_department_unit_id,p_reports_to_person_id,'pending',p_start_date,p_end_date,nullif(trim(p_contract_reference),''),nullif(trim(p_notes),''),v_actor,v_actor) returning id into v_id;
 insert into makgotla.workforce_employment_events(authority_id,employment_record_id,event_type,previous_status,new_status,reason,change_payload,actor_user_id)
 values(p_authority_id,v_id,'created',null,'pending',trim(p_reason),jsonb_build_object('employee_number',trim(p_employee_number),'job_title',trim(p_job_title),'employment_type',p_employment_type),v_actor);
 return v_id;
end; $$;
create or replace function makgotla.update_workforce_employment(
 p_authority_id uuid,p_employment_id uuid,p_employee_number text,p_job_title text,p_employment_type text,
 p_department_unit_id uuid,p_reports_to_person_id uuid,p_employment_status text,p_start_date date,
 p_end_date date,p_contract_reference text,p_notes text,p_reason text
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_old makgotla.workforce_employment_records%rowtype;v_event text;v_id uuid;
begin
 if v_actor is null or not private.has_authority_admin_access(p_authority_id) then raise exception 'Authority administrator access required'; end if;
 if p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 then raise exception 'A reason is required'; end if;
 if p_employment_type is null or p_employment_type not in ('permanent','fixed_term','temporary','contractor','intern')
 or p_employment_status is null or p_employment_status not in ('pending','active','on_leave','suspended','ended')
 or p_employee_number is null or char_length(trim(p_employee_number)) not between 2 and 64
 or p_job_title is null or char_length(trim(p_job_title)) not between 2 and 160
 or p_start_date is null or (p_end_date is not null and p_end_date<p_start_date)
 or (p_employment_status='ended' and (p_end_date is null or p_end_date>current_date))
 or (p_contract_reference is not null and char_length(p_contract_reference)>120)
 or (p_notes is not null and char_length(p_notes)>2000) then raise exception 'Invalid workforce details'; end if;
 select * into v_old from makgotla.workforce_employment_records where id=p_employment_id and authority_id=p_authority_id for update;
 if not found then raise exception 'Workforce record not found'; end if;
 if not exists(select 1 from makgotla.people p where p.id=v_old.person_id and p.authority_id=p_authority_id and p.person_status='active') then raise exception 'Person must be active and belong to this authority'; end if;
 if p_department_unit_id is not null and not exists(select 1 from makgotla.governance_units u where u.id=p_department_unit_id and u.authority_id=p_authority_id and u.status='active') then raise exception 'Department must be an active unit in this authority'; end if;
 if p_reports_to_person_id is not null and (p_reports_to_person_id=v_old.person_id or not exists(select 1 from makgotla.workforce_employment_records m where m.authority_id=p_authority_id and m.person_id=p_reports_to_person_id and m.employment_status='active')) then raise exception 'Reporting manager must be a different active employee in this authority'; end if;
 update makgotla.workforce_employment_records set employee_number=trim(p_employee_number),job_title=trim(p_job_title),employment_type=p_employment_type,department_unit_id=p_department_unit_id,reports_to_person_id=p_reports_to_person_id,employment_status=p_employment_status,start_date=p_start_date,end_date=p_end_date,contract_reference=nullif(trim(p_contract_reference),''),notes=nullif(trim(p_notes),''),updated_by=v_actor,updated_at=now()
 where id=p_employment_id and authority_id=p_authority_id returning id into v_id;
 v_event:=case when v_old.employment_status is distinct from p_employment_status then 'status_changed' else 'details_updated' end;
 insert into makgotla.workforce_employment_events(authority_id,employment_record_id,event_type,previous_status,new_status,reason,change_payload,actor_user_id)
 values(p_authority_id,v_id,v_event,v_old.employment_status,p_employment_status,trim(p_reason),jsonb_build_object(
 'employee_number',jsonb_build_object('from',v_old.employee_number,'to',trim(p_employee_number)),
 'job_title',jsonb_build_object('from',v_old.job_title,'to',trim(p_job_title)),
 'employment_type',jsonb_build_object('from',v_old.employment_type,'to',p_employment_type),
 'department_unit_id',jsonb_build_object('from',v_old.department_unit_id,'to',p_department_unit_id),
 'reports_to_person_id',jsonb_build_object('from',v_old.reports_to_person_id,'to',p_reports_to_person_id),
 'start_date',jsonb_build_object('from',v_old.start_date,'to',p_start_date),
 'end_date',jsonb_build_object('from',v_old.end_date,'to',p_end_date)),v_actor);
 return v_id;
end; $$;
revoke all on function makgotla.create_workforce_employment(uuid,uuid,text,text,text,uuid,uuid,date,date,text,text,text) from public,anon;
revoke all on function makgotla.update_workforce_employment(uuid,uuid,text,text,text,uuid,uuid,text,date,date,text,text,text) from public,anon;
grant execute on function makgotla.create_workforce_employment(uuid,uuid,text,text,text,uuid,uuid,date,date,text,text,text) to authenticated;
grant execute on function makgotla.update_workforce_employment(uuid,uuid,text,text,text,uuid,uuid,text,date,date,text,text,text) to authenticated;

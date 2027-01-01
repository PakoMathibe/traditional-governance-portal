-- S58 follow-up: require nominated cover staff to report to the same verified supervisor.
create or replace function makgotla.supervisor_submit_workforce_leave_request(
 p_employment_record_id uuid,p_leave_type_id uuid,p_start_date date,p_end_date date,
 p_days_requested numeric,p_reason text,p_cover_employment_record_id uuid
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_employee makgotla.workforce_employment_records%rowtype;v_requires_cover boolean;v_request_id uuid;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 if p_employment_record_id is null or p_leave_type_id is null or p_start_date is null or p_end_date is null
  or p_end_date<p_start_date or p_days_requested is null or p_days_requested<=0 or p_days_requested>365
  or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then raise exception 'Invalid leave request'; end if;
 select e.* into v_employee from makgotla.workforce_employment_records e
 join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
 where e.id=p_employment_record_id and e.employment_status='active' and pal.user_id=v_actor
  and pal.link_type='self' and pal.verification_status='verified';
 if not found then raise exception 'You are not the verified direct supervisor for this employee'; end if;
 select t.requires_cover into v_requires_cover from makgotla.workforce_leave_types t
 where t.id=p_leave_type_id and t.authority_id=v_employee.authority_id and t.is_active;
 if not found then raise exception 'Active leave category not found'; end if;
 if v_requires_cover and p_cover_employment_record_id is null then raise exception 'A cover employee is required for this leave category'; end if;
 if p_cover_employment_record_id is not null then
  if p_cover_employment_record_id=v_employee.id or not exists (
   select 1 from makgotla.workforce_employment_records c
   join makgotla.person_account_links cover_supervisor
    on cover_supervisor.authority_id=c.authority_id and cover_supervisor.person_id=c.reports_to_person_id
   where c.id=p_cover_employment_record_id and c.authority_id=v_employee.authority_id
    and c.employment_status='active' and cover_supervisor.user_id=v_actor
    and cover_supervisor.link_type='self' and cover_supervisor.verification_status='verified'
  ) then raise exception 'Cover must be another active direct report in your team'; end if;
  if exists(select 1 from makgotla.workforce_leave_requests r where r.authority_id=v_employee.authority_id
   and r.employment_record_id=p_cover_employment_record_id and r.request_status in ('pending','approved')
   and daterange(r.start_date,r.end_date,'[]') && daterange(p_start_date,p_end_date,'[]')) then
   raise exception 'Cover employee already has overlapping pending or approved leave'; end if;
 end if;
 if exists(select 1 from makgotla.workforce_leave_requests r where r.authority_id=v_employee.authority_id
  and r.employment_record_id=v_employee.id and r.request_status in ('pending','approved')
  and daterange(r.start_date,r.end_date,'[]') && daterange(p_start_date,p_end_date,'[]')) then
  raise exception 'Employee already has overlapping pending or approved leave'; end if;
 insert into makgotla.workforce_leave_requests(authority_id,employment_record_id,leave_type_id,start_date,end_date,
  days_requested,reason,cover_employment_record_id,submitted_by)
 values(v_employee.authority_id,v_employee.id,p_leave_type_id,p_start_date,p_end_date,p_days_requested,
  trim(p_reason),p_cover_employment_record_id,v_actor) returning id into v_request_id;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id)
 values(v_employee.authority_id,v_request_id,'submitted',trim(p_reason),v_actor);
 return v_request_id;
end; $$;

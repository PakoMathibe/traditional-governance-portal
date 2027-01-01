-- S58: direct supervisor review and cover assignment for workforce leave.
-- Uses the existing reports_to_person_id relationship; no new employee or authority data is seeded.
create policy workforce_leave_requests_supervisor_select on makgotla.workforce_leave_requests
for select to authenticated using (
  exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where e.id=workforce_leave_requests.employment_record_id and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_requests_supervisor_insert on makgotla.workforce_leave_requests
for insert to authenticated with check (
  submitted_by=(select auth.uid()) and request_status='pending' and decided_by is null and decided_at is null
  and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where e.id=workforce_leave_requests.employment_record_id and e.authority_id=workforce_leave_requests.authority_id
      and e.employment_status='active' and pal.user_id=(select auth.uid())
      and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_requests_supervisor_update on makgotla.workforce_leave_requests
for update to authenticated using (
  request_status='pending' and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where e.id=workforce_leave_requests.employment_record_id and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
) with check (
  request_status in ('approved','rejected') and decided_by=(select auth.uid()) and decided_at is not null
  and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where e.id=workforce_leave_requests.employment_record_id and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_events_supervisor_select on makgotla.workforce_leave_events
for select to authenticated using (
  exists (
    select 1 from makgotla.workforce_leave_requests r
    join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where r.id=workforce_leave_events.leave_request_id and pal.user_id=(select auth.uid())
      and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_events_supervisor_insert on makgotla.workforce_leave_events
for insert to authenticated with check (
  actor_user_id=(select auth.uid()) and event_type in ('submitted','approved','rejected')
  and exists (
    select 1 from makgotla.workforce_leave_requests r
    join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
    where r.id=workforce_leave_events.leave_request_id and pal.user_id=(select auth.uid())
      and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_balance_approval_insert on makgotla.workforce_leave_balance_transactions
for insert to authenticated with check (
  transaction_type='approved_leave' and actor_user_id=(select auth.uid()) and source_request_id is not null
  and exists (
    select 1 from makgotla.workforce_leave_requests r
    where r.id=workforce_leave_balance_transactions.source_request_id
      and r.authority_id=workforce_leave_balance_transactions.authority_id
      and r.employment_record_id=workforce_leave_balance_transactions.employment_record_id
      and r.leave_type_id=workforce_leave_balance_transactions.leave_type_id
      and r.request_status='approved' and r.decided_by=(select auth.uid())
      and workforce_leave_balance_transactions.days_delta=-r.days_requested
  )
  and (
    private.has_authority_admin_access(authority_id)
    or exists (
      select 1 from makgotla.workforce_leave_requests r
      join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id
      join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
      where r.id=workforce_leave_balance_transactions.source_request_id
        and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
    )
  )
);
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
   select 1 from makgotla.workforce_employment_records c where c.id=p_cover_employment_record_id
   and c.authority_id=v_employee.authority_id and c.employment_status='active'
  ) then raise exception 'Cover must be a different active employee in this authority'; end if;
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
create or replace function makgotla.decide_workforce_leave_request(
 p_authority_id uuid,p_leave_request_id uuid,p_decision text,p_reason text
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_req makgotla.workforce_leave_requests%rowtype;v_balance numeric;
 v_is_admin boolean;v_is_supervisor boolean;v_id uuid;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 v_is_admin:=private.has_authority_admin_access(p_authority_id);
 if p_decision not in ('approved','rejected') or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then
  raise exception 'A decision reason is required'; end if;
 select * into v_req from makgotla.workforce_leave_requests where id=p_leave_request_id and authority_id=p_authority_id for update;
 if not found or v_req.request_status<>'pending' then raise exception 'Pending leave request not found'; end if;
 select exists(select 1 from makgotla.workforce_employment_records e
  join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
  where e.id=v_req.employment_record_id and e.authority_id=p_authority_id and pal.user_id=v_actor
   and pal.link_type='self' and pal.verification_status='verified') into v_is_supervisor;
 if not v_is_admin and not v_is_supervisor then raise exception 'Direct supervisor or authority administrator access required'; end if;
 if v_req.submitted_by=v_actor then raise exception 'A person cannot approve or reject a leave request they submitted'; end if;
 perform 1 from makgotla.workforce_employment_records where id=v_req.employment_record_id and authority_id=p_authority_id for update;
 if p_decision='approved' then
  select coalesce(sum(days_delta),0) into v_balance from makgotla.workforce_leave_balance_transactions
  where authority_id=p_authority_id and employment_record_id=v_req.employment_record_id and leave_type_id=v_req.leave_type_id;
  if v_balance<v_req.days_requested then raise exception 'Insufficient leave balance'; end if;
  if exists(select 1 from makgotla.workforce_leave_requests where authority_id=p_authority_id
   and employment_record_id=v_req.employment_record_id and id<>v_req.id and request_status='approved'
   and daterange(start_date,end_date,'[]') && daterange(v_req.start_date,v_req.end_date,'[]')) then
   raise exception 'Employee has overlapping approved leave'; end if;
  if v_req.cover_employment_record_id is not null and exists(select 1 from makgotla.workforce_leave_requests
   where authority_id=p_authority_id and employment_record_id=v_req.cover_employment_record_id
   and id<>v_req.id and request_status in ('pending','approved')
   and daterange(start_date,end_date,'[]') && daterange(v_req.start_date,v_req.end_date,'[]')) then
   raise exception 'Cover employee is no longer available'; end if;
  insert into makgotla.workforce_leave_balance_transactions(authority_id,employment_record_id,leave_type_id,
   transaction_type,days_delta,effective_date,source_request_id,reason,actor_user_id)
  values(p_authority_id,v_req.employment_record_id,v_req.leave_type_id,'approved_leave',-v_req.days_requested,
   v_req.start_date,v_req.id,trim(p_reason),v_actor);
 end if;
 update makgotla.workforce_leave_requests set request_status=p_decision,decided_by=v_actor,decided_at=now(),
  decision_reason=trim(p_reason) where id=v_req.id returning id into v_id;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id)
 values(p_authority_id,v_id,p_decision,trim(p_reason),v_actor);
 return v_id;
end; $$;
revoke all on function makgotla.supervisor_submit_workforce_leave_request(uuid,uuid,date,date,numeric,text,uuid) from public,anon;
grant execute on function makgotla.supervisor_submit_workforce_leave_request(uuid,uuid,date,date,numeric,text,uuid) to authenticated;
revoke all on function makgotla.decide_workforce_leave_request(uuid,uuid,text,text) from public,anon;
grant execute on function makgotla.decide_workforce_leave_request(uuid,uuid,text,text) to authenticated;

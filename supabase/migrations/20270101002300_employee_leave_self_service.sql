-- S57: employee self-service leave requests and personal leave balances.
-- Existing leave policy, balances and approval decisions remain authority-admin controlled.
create policy workforce_leave_types_employee_select on makgotla.workforce_leave_types
for select to authenticated using (
  is_active and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.authority_id=workforce_leave_types.authority_id
      and e.employment_status in ('active','on_leave')
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_balance_employee_select on makgotla.workforce_leave_balance_transactions
for select to authenticated using (
  exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.id=workforce_leave_balance_transactions.employment_record_id
      and e.authority_id=workforce_leave_balance_transactions.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_requests_employee_select on makgotla.workforce_leave_requests
for select to authenticated using (
  exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.id=workforce_leave_requests.employment_record_id
      and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_events_employee_select on makgotla.workforce_leave_events
for select to authenticated using (
  exists (
    select 1 from makgotla.workforce_leave_requests r
    join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where r.id=workforce_leave_events.leave_request_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_requests_employee_insert on makgotla.workforce_leave_requests
for insert to authenticated with check (
  submitted_by=(select auth.uid()) and request_status='pending'
  and decided_by is null and decided_at is null
  and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.id=workforce_leave_requests.employment_record_id
      and e.authority_id=workforce_leave_requests.authority_id
      and e.employment_status='active'
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_requests_employee_cancel on makgotla.workforce_leave_requests
for update to authenticated using (
  request_status='pending' and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.id=workforce_leave_requests.employment_record_id
      and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
) with check (
  request_status='cancelled' and decided_by=(select auth.uid()) and decided_at is not null
  and exists (
    select 1 from makgotla.workforce_employment_records e
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where e.id=workforce_leave_requests.employment_record_id
      and e.authority_id=workforce_leave_requests.authority_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create policy workforce_leave_events_employee_insert on makgotla.workforce_leave_events
for insert to authenticated with check (
  actor_user_id=(select auth.uid()) and event_type in ('submitted','cancelled')
  and exists (
    select 1 from makgotla.workforce_leave_requests r
    join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id
    join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id
    where r.id=workforce_leave_events.leave_request_id
      and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'
  )
);
create or replace function makgotla.employee_submit_workforce_leave_request(
  p_leave_type_id uuid,p_start_date date,p_end_date date,p_days_requested numeric,p_reason text
) returns uuid language plpgsql security invoker
set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_employee makgotla.workforce_employment_records%rowtype;v_requires_cover boolean;v_request_id uuid;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 if p_start_date is null or p_end_date is null or p_end_date<p_start_date or p_days_requested is null or p_days_requested<=0 or p_days_requested>365 or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then raise exception 'Invalid leave request'; end if;
 select e.* into v_employee from makgotla.workforce_employment_records e join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id where pal.user_id=v_actor and pal.link_type='self' and pal.verification_status='verified' and e.employment_status='active' order by e.start_date desc,e.created_at desc limit 1 for update of e;
 if not found then raise exception 'No active employee record is linked to this account'; end if;
 select t.requires_cover into v_requires_cover from makgotla.workforce_leave_types t where t.id=p_leave_type_id and t.authority_id=v_employee.authority_id and t.is_active;
 if not found then raise exception 'Active leave category not found'; end if;
 if v_requires_cover then raise exception 'This leave category requires a cover arrangement. Please ask your supervisor to submit it.'; end if;
 if exists(select 1 from makgotla.workforce_leave_requests r where r.authority_id=v_employee.authority_id and r.employment_record_id=v_employee.id and r.request_status in ('pending','approved') and daterange(r.start_date,r.end_date,'[]') && daterange(p_start_date,p_end_date,'[]')) then raise exception 'You already have overlapping pending or approved leave'; end if;
 insert into makgotla.workforce_leave_requests(authority_id,employment_record_id,leave_type_id,start_date,end_date,days_requested,reason,submitted_by) values(v_employee.authority_id,v_employee.id,p_leave_type_id,p_start_date,p_end_date,p_days_requested,trim(p_reason),v_actor) returning id into v_request_id;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id) values(v_employee.authority_id,v_request_id,'submitted',trim(p_reason),v_actor);
 return v_request_id;
end; $$;
create or replace function makgotla.employee_cancel_workforce_leave_request(p_leave_request_id uuid,p_reason text)
returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_request makgotla.workforce_leave_requests%rowtype;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 if p_leave_request_id is null or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then raise exception 'A cancellation reason is required'; end if;
 select r.* into v_request from makgotla.workforce_leave_requests r join makgotla.workforce_employment_records e on e.id=r.employment_record_id and e.authority_id=r.authority_id join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id where r.id=p_leave_request_id and r.request_status='pending' and pal.user_id=v_actor and pal.link_type='self' and pal.verification_status='verified' for update of r;
 if not found then raise exception 'Pending leave request not found or no longer cancellable'; end if;
 update makgotla.workforce_leave_requests set request_status='cancelled',decided_by=v_actor,decided_at=now(),decision_reason=trim(p_reason) where id=v_request.id;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id) values(v_request.authority_id,v_request.id,'cancelled',trim(p_reason),v_actor);
 return v_request.id;
end; $$;
grant execute on function makgotla.employee_submit_workforce_leave_request(uuid,date,date,numeric,text) to authenticated;
grant execute on function makgotla.employee_cancel_workforce_leave_request(uuid,text) to authenticated;

-- S57 follow-up: resolve the employee through the verified self-link without requiring UPDATE access to the employment register.
create or replace function makgotla.employee_submit_workforce_leave_request(
 p_leave_type_id uuid,p_start_date date,p_end_date date,p_days_requested numeric,p_reason text
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_employee makgotla.workforce_employment_records%rowtype;v_requires_cover boolean;v_request_id uuid;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 if p_start_date is null or p_end_date is null or p_end_date<p_start_date or p_days_requested is null or p_days_requested<=0 or p_days_requested>365 or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then raise exception 'Invalid leave request'; end if;
 select e.* into v_employee from makgotla.workforce_employment_records e join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.person_id where pal.user_id=v_actor and pal.link_type='self' and pal.verification_status='verified' and e.employment_status='active' order by e.start_date desc,e.created_at desc limit 1;
 if not found then raise exception 'No active employee record is linked to this account'; end if;
 select t.requires_cover into v_requires_cover from makgotla.workforce_leave_types t where t.id=p_leave_type_id and t.authority_id=v_employee.authority_id and t.is_active;
 if not found then raise exception 'Active leave category not found'; end if;
 if v_requires_cover then raise exception 'This leave category requires a cover arrangement. Please ask your supervisor to submit it.'; end if;
 if exists(select 1 from makgotla.workforce_leave_requests r where r.authority_id=v_employee.authority_id and r.employment_record_id=v_employee.id and r.request_status in ('pending','approved') and daterange(r.start_date,r.end_date,'[]') && daterange(p_start_date,p_end_date,'[]')) then raise exception 'You already have overlapping pending or approved leave'; end if;
 insert into makgotla.workforce_leave_requests(authority_id,employment_record_id,leave_type_id,start_date,end_date,days_requested,reason,submitted_by) values(v_employee.authority_id,v_employee.id,p_leave_type_id,p_start_date,p_end_date,p_days_requested,trim(p_reason),v_actor) returning id into v_request_id;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id) values(v_employee.authority_id,v_request_id,'submitted',trim(p_reason),v_actor);
 return v_request_id;
end; $$;
grant execute on function makgotla.employee_submit_workforce_leave_request(uuid,date,date,numeric,text) to authenticated;

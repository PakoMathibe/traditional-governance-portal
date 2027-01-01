-- S58 follow-up: persist the decision before the linked balance debit so the constrained ledger policy can verify the approved request.
create or replace function makgotla.decide_workforce_leave_request(
 p_authority_id uuid,p_leave_request_id uuid,p_decision text,p_reason text
) returns uuid language plpgsql security invoker set search_path=makgotla,private,pg_temp as $$
declare v_actor uuid:=auth.uid();v_req makgotla.workforce_leave_requests%rowtype;v_balance numeric;
 v_is_admin boolean;v_is_supervisor boolean;v_id uuid;
begin
 if v_actor is null then raise exception 'Sign in required'; end if;
 v_is_admin:=private.has_authority_admin_access(p_authority_id);
 if p_decision not in ('approved','rejected') or p_reason is null or char_length(trim(p_reason)) not between 3 and 2000 then raise exception 'A decision reason is required'; end if;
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
   and daterange(start_date,end_date,'[]') && daterange(v_req.start_date,v_req.end_date,'[]')) then raise exception 'Employee has overlapping approved leave'; end if;
  if v_req.cover_employment_record_id is not null and exists(select 1 from makgotla.workforce_leave_requests
   where authority_id=p_authority_id and employment_record_id=v_req.cover_employment_record_id
   and id<>v_req.id and request_status in ('pending','approved')
   and daterange(start_date,end_date,'[]') && daterange(v_req.start_date,v_req.end_date,'[]')) then raise exception 'Cover employee is no longer available'; end if;
 end if;
 update makgotla.workforce_leave_requests set request_status=p_decision,decided_by=v_actor,decided_at=now(),
  decision_reason=trim(p_reason) where id=v_req.id returning id into v_id;
 if p_decision='approved' then
  insert into makgotla.workforce_leave_balance_transactions(authority_id,employment_record_id,leave_type_id,
   transaction_type,days_delta,effective_date,source_request_id,reason,actor_user_id)
  values(p_authority_id,v_req.employment_record_id,v_req.leave_type_id,'approved_leave',-v_req.days_requested,
   v_req.start_date,v_req.id,trim(p_reason),v_actor);
 end if;
 insert into makgotla.workforce_leave_events(authority_id,leave_request_id,event_type,reason,actor_user_id)
 values(p_authority_id,v_id,p_decision,trim(p_reason),v_actor);
 return v_id;
end; $$;

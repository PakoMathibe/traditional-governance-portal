create or replace function makgotla.assign_application_case(
  p_authority_id uuid, p_service_type text, p_application_id uuid,
  p_assignee_user_id uuid, p_actor_user_id uuid, p_due_date date, p_reason text
) returns uuid
language plpgsql
security invoker
set search_path = makgotla, pg_temp
as $$
declare
  v_current makgotla.application_case_assignments%rowtype;
  v_new_id uuid;
  v_event text;
begin
  select * into v_current
  from makgotla.application_case_assignments
  where authority_id = p_authority_id and service_type = p_service_type
    and application_id = p_application_id and assignment_status = 'active'
  for update;

  if found then
    update makgotla.application_case_assignments set assignment_status = 'reassigned', ended_at = now()
    where id = v_current.id;
    v_event := 'reassigned';
  else
    v_event := 'assigned';
  end if;

  insert into makgotla.application_case_assignments (
    authority_id, service_type, application_id, assignee_user_id, assigned_by, due_date, assignment_reason
  ) values (
    p_authority_id, p_service_type, p_application_id, p_assignee_user_id, p_actor_user_id, p_due_date, p_reason
  ) returning id into v_new_id;

  insert into makgotla.application_case_assignment_events (
    authority_id, assignment_id, service_type, application_id, event_type,
    previous_assignee_user_id, new_assignee_user_id, previous_due_date, new_due_date, reason, actor_user_id
  ) values (
    p_authority_id, v_new_id, p_service_type, p_application_id, v_event,
    v_current.assignee_user_id, p_assignee_user_id, v_current.due_date, p_due_date, p_reason, p_actor_user_id
  );
  return v_new_id;
end;
$$;
revoke all on function makgotla.assign_application_case(uuid,text,uuid,uuid,uuid,date,text) from public, anon, authenticated;
grant execute on function makgotla.assign_application_case(uuid,text,uuid,uuid,uuid,date,text) to service_role;
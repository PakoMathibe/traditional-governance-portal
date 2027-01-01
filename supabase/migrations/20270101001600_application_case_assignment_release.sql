create or replace function makgotla.release_application_case(
  p_authority_id uuid, p_service_type text, p_application_id uuid, p_actor_user_id uuid, p_reason text
) returns boolean
language plpgsql
security invoker
set search_path = makgotla, pg_temp
as $$
declare
  v_current makgotla.application_case_assignments%rowtype;
begin
  select * into v_current
  from makgotla.application_case_assignments
  where authority_id = p_authority_id and service_type = p_service_type
    and application_id = p_application_id and assignment_status = 'active'
  for update;
  if not found then return false; end if;

  update makgotla.application_case_assignments set assignment_status = 'released', ended_at = now()
  where id = v_current.id;

  insert into makgotla.application_case_assignment_events (
    authority_id, assignment_id, service_type, application_id, event_type,
    previous_assignee_user_id, new_assignee_user_id, previous_due_date, new_due_date, reason, actor_user_id
  ) values (
    p_authority_id, v_current.id, p_service_type, p_application_id, 'released',
    v_current.assignee_user_id, null, v_current.due_date, null, p_reason, p_actor_user_id
  );
  return true;
end;
$$;
revoke all on function makgotla.release_application_case(uuid,text,uuid,uuid,text) from public, anon, authenticated;
grant execute on function makgotla.release_application_case(uuid,text,uuid,uuid,text) to service_role;
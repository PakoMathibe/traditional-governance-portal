-- S100: audit and protect the authority governance hierarchy.
create or replace function private.audit_governance_structure_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  row_data jsonb;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
  else
    row_data := to_jsonb(new);
  end if;

  insert into makgotla.audit_events(
    authority_id, actor_user_id, action, resource_type, resource_id,
    outcome, details, occurred_at
  )
  values(
    (row_data->>'authority_id')::uuid,
    auth.uid(),
    'governance_structure.' || lower(tg_op),
    tg_table_name,
    row_data->>'id',
    'success',
    jsonb_build_object('record', row_data),
    now()
  );

  return coalesce(new, old);
end;
$function$;

create or replace function private.prevent_governance_structure_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  raise exception 'Governance structure records cannot be deleted; deactivate or archive them instead.'
    using errcode = '55000';
end;
$function$;

revoke all on function private.audit_governance_structure_change() from public, anon, authenticated;
revoke all on function private.prevent_governance_structure_delete() from public, anon, authenticated;

drop trigger if exists governance_units_audit on makgotla.governance_units;
create trigger governance_units_audit
after insert or update on makgotla.governance_units
for each row execute function private.audit_governance_structure_change();

drop trigger if exists governance_unit_types_audit on makgotla.governance_unit_types;
create trigger governance_unit_types_audit
after insert or update on makgotla.governance_unit_types
for each row execute function private.audit_governance_structure_change();

drop trigger if exists governance_units_no_delete on makgotla.governance_units;
create trigger governance_units_no_delete
before delete on makgotla.governance_units
for each row execute function private.prevent_governance_structure_delete();

drop trigger if exists governance_unit_types_no_delete on makgotla.governance_unit_types;
create trigger governance_unit_types_no_delete
before delete on makgotla.governance_unit_types
for each row execute function private.prevent_governance_structure_delete();

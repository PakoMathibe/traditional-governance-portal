-- S101: preserve an immutable audit trail for authority official access changes.
create or replace function private.audit_authority_membership_change()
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
    'authority_membership.' || lower(tg_op),
    tg_table_name,
    row_data->>'id',
    'success',
    jsonb_build_object('record', row_data),
    now()
  );

  return new;
end;
$function$;

create or replace function private.prevent_authority_membership_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  raise exception 'Authority membership history cannot be deleted; suspend or revoke access instead.'
    using errcode = '55000';
end;
$function$;

revoke all on function private.audit_authority_membership_change() from public, anon, authenticated;
revoke all on function private.prevent_authority_membership_delete() from public, anon, authenticated;

drop trigger if exists authority_memberships_audit on makgotla.authority_memberships;
create trigger authority_memberships_audit
after insert or update on makgotla.authority_memberships
for each row execute function private.audit_authority_membership_change();

drop trigger if exists authority_memberships_no_delete on makgotla.authority_memberships;
create trigger authority_memberships_no_delete
before delete on makgotla.authority_memberships
for each row execute function private.prevent_authority_membership_delete();

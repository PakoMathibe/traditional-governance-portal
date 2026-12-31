alter table makgotla.land_succession_attachments
  add column if not exists sha256 text,
  add column if not exists integrity_recorded_at timestamptz;
alter table makgotla.succession_family_response_attachments
  add column if not exists sha256 text,
  add column if not exists integrity_recorded_at timestamptz;
create table if not exists private.succession_document_audit_events (
  id uuid primary key default gen_random_uuid(),
  source_table text not null check (source_table in ('land_succession_attachments','succession_family_response_attachments')),
  source_id uuid not null,
  authority_id uuid not null,
  action text not null check (action in ('insert','upload_completed')),
  actor_id uuid,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
revoke all on private.succession_document_audit_events from public, anon, authenticated;
create or replace function private.audit_succession_document_metadata()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_row jsonb; v_action text;
begin
  if tg_op = 'DELETE' then raise exception 'document_records_are_retained_and_cannot_be_deleted'; end if;
  if tg_op = 'UPDATE' then
    if old.upload_status = 'available' and new is distinct from old then
      raise exception 'available_document_records_are_immutable_create_a_new_record_for_replacement';
    end if;
    if old.upload_status = 'pending' and new.upload_status = 'available' then
      if new.sha256 is null or new.sha256 !~ '^[0-9a-f]{64}$' or new.integrity_recorded_at is null then
        raise exception 'sha256_integrity_metadata_required_before_completion';
      end if;
      v_action := 'upload_completed';
    else return new;
    end if;
    v_row := to_jsonb(new);
  else v_action := 'insert'; v_row := to_jsonb(new);
  end if;
  insert into private.succession_document_audit_events
    (source_table,source_id,authority_id,action,actor_id,metadata)
  values (tg_table_name,(v_row->>'id')::uuid,(v_row->>'authority_id')::uuid,v_action,
    coalesce(auth.uid(),(v_row->>'uploaded_by')::uuid),
    jsonb_build_object('storage_path',v_row->>'storage_path','original_file_name',v_row->>'original_file_name',
      'mime_type',v_row->>'mime_type','size_bytes',v_row->>'size_bytes','upload_status',v_row->>'upload_status',
      'sha256',v_row->>'sha256','integrity_recorded_at',v_row->>'integrity_recorded_at'));
  return new;
end; $$;
revoke all on function private.audit_succession_document_metadata() from public, anon, authenticated;
drop trigger if exists land_succession_attachment_integrity_audit on makgotla.land_succession_attachments;
create trigger land_succession_attachment_integrity_audit before insert or update or delete on makgotla.land_succession_attachments for each row execute function private.audit_succession_document_metadata();
drop trigger if exists family_succession_attachment_integrity_audit on makgotla.succession_family_response_attachments;
create trigger family_succession_attachment_integrity_audit before insert or update or delete on makgotla.succession_family_response_attachments for each row execute function private.audit_succession_document_metadata();
create or replace function makgotla.complete_succession_family_attachment(p_attachment_id uuid,p_sha256 text default null)
returns boolean language plpgsql security definer set search_path = '' as $function$
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$' then raise exception 'valid_sha256_required'; end if;
  update makgotla.succession_family_response_attachments set upload_status='available',sha256=p_sha256,integrity_recorded_at=pg_catalog.now()
  where id=p_attachment_id and uploaded_by=auth.uid() and upload_status='pending';
  return found;
end $function$;
drop function if exists makgotla.complete_succession_family_attachment(uuid);
revoke all on function makgotla.complete_succession_family_attachment(uuid,text) from public,anon;
grant execute on function makgotla.complete_succession_family_attachment(uuid,text) to authenticated;

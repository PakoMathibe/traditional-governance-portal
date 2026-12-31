alter table makgotla.governance_documents add column if not exists review_notes text;

create table if not exists makgotla.governance_document_versions (
 id uuid primary key default gen_random_uuid(),
 document_id uuid not null references makgotla.governance_documents(id) on delete restrict,
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 version_number integer not null check(version_number>0),
 storage_path text not null unique,
 original_file_name text not null,
 mime_type text not null,
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=10485760),
 uploaded_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 unique(document_id,version_number)
);
create index if not exists governance_document_versions_doc_idx on makgotla.governance_document_versions(document_id,version_number desc);
alter table makgotla.governance_document_versions enable row level security;
create policy governance_document_versions_admin_select on makgotla.governance_document_versions for select to authenticated using(private.has_authority_admin_access(authority_id));
drop policy if exists governance_document_versions_admin_insert on makgotla.governance_document_versions;
revoke insert,update,delete on makgotla.governance_document_versions from authenticated;
grant select on makgotla.governance_document_versions to authenticated;

create table if not exists makgotla.governance_document_events (
 id bigint generated always as identity primary key,
 document_id uuid not null references makgotla.governance_documents(id) on delete restrict,
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 actor_id uuid references auth.users(id) on delete set null,
 event_type text not null check(event_type in ('created','status_changed','new_version','metadata_changed')),
 old_status text,
 new_status text,
 version_number integer,
 event_details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists governance_document_events_doc_idx on makgotla.governance_document_events(document_id,created_at desc);
alter table makgotla.governance_document_events enable row level security;
create policy governance_document_events_admin_select on makgotla.governance_document_events for select to authenticated using(private.has_authority_admin_access(authority_id));
grant select on makgotla.governance_document_events to authenticated;

insert into makgotla.governance_document_versions(document_id,authority_id,version_number,storage_path,original_file_name,mime_type,size_bytes,uploaded_by,created_at)
select id,authority_id,version_number,storage_path,original_file_name,mime_type,size_bytes,uploaded_by,created_at from makgotla.governance_documents
on conflict(document_id,version_number) do nothing;

create or replace function private.guard_governance_document_update()
returns trigger language plpgsql set search_path = '' as $$
begin
 if new.id<>old.id or new.authority_id<>old.authority_id or new.uploaded_by<>old.uploaded_by or new.created_at<>old.created_at then
  raise exception 'Document identity fields are immutable';
 end if;
 if old.document_status in ('submitted','approved','published','archived') and
   (new.title,new.category,new.reference_number,new.description,new.meeting_id,new.resolution_id,new.body_id,new.effective_date)
   is distinct from (old.title,old.category,old.reference_number,old.description,old.meeting_id,old.resolution_id,old.body_id,old.effective_date) then
  raise exception 'Submitted or approved document metadata cannot be silently changed';
 end if;
 if (new.storage_path,new.original_file_name,new.mime_type,new.size_bytes,new.version_number)
   is distinct from (old.storage_path,old.original_file_name,old.mime_type,old.size_bytes,old.version_number) then
  if old.document_status not in ('approved','published') or new.version_number<>old.version_number+1 or new.storage_path=old.storage_path or new.document_status<>'draft' then
   raise exception 'A new document version must increment the version and return to draft from an approved or published record';
  end if;
 end if;
 if old.document_status='archived' then raise exception 'Archived documents are read-only'; end if;
 if not ((old.document_status='draft' and new.document_status='submitted') or
 (old.document_status='submitted' and new.document_status in ('approved','rejected')) or
 (old.document_status='rejected' and new.document_status='draft') or
 (old.document_status='approved' and new.document_status in ('published','archived','draft')) or
 (old.document_status='published' and new.document_status in ('archived','draft')) or
 (old.document_status=new.document_status)) then
  raise exception 'Invalid governance document status transition';
 end if;
 return new;
end; $$;

create or replace function private.capture_governance_document_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_event text;
begin
 if tg_op='INSERT' then
  insert into makgotla.governance_document_versions(document_id,authority_id,version_number,storage_path,original_file_name,mime_type,size_bytes,uploaded_by,created_at)
  values(new.id,new.authority_id,new.version_number,new.storage_path,new.original_file_name,new.mime_type,new.size_bytes,new.uploaded_by,new.created_at)
  on conflict(document_id,version_number) do nothing;
  insert into makgotla.governance_document_events(document_id,authority_id,actor_id,event_type,new_status,version_number,event_details)
  values(new.id,new.authority_id,auth.uid(),'created',new.document_status,new.version_number,jsonb_build_object('title',new.title,'category',new.category));
  return new;
 end if;
 if new.storage_path is distinct from old.storage_path then
  insert into makgotla.governance_document_versions(document_id,authority_id,version_number,storage_path,original_file_name,mime_type,size_bytes,uploaded_by)
  values(new.id,new.authority_id,new.version_number,new.storage_path,new.original_file_name,new.mime_type,new.size_bytes,auth.uid());
  v_event:='new_version';
 elsif new.document_status is distinct from old.document_status then v_event:='status_changed';
 else v_event:='metadata_changed'; end if;
 insert into makgotla.governance_document_events(document_id,authority_id,actor_id,event_type,old_status,new_status,version_number,event_details)
 values(new.id,new.authority_id,auth.uid(),v_event,old.document_status,new.document_status,new.version_number,
 jsonb_build_object('previous_version',old.version_number,'current_version',new.version_number,'reviewed_by',new.reviewed_by,'reviewed_at',new.reviewed_at,'review_notes',new.review_notes));
 return new;
end; $$;
revoke all on function private.capture_governance_document_change() from public,anon,authenticated;

drop policy if exists governance_records_admin_delete on storage.objects;

drop trigger if exists governance_documents_guard_update on makgotla.governance_documents;
create trigger governance_documents_guard_update before update on makgotla.governance_documents for each row execute function private.guard_governance_document_update();
drop trigger if exists governance_documents_capture_change on makgotla.governance_documents;
create trigger governance_documents_capture_change after insert or update on makgotla.governance_documents for each row execute function private.capture_governance_document_change();

drop policy if exists governance_records_admin_delete on storage.objects;

create or replace function private.reject_governance_document_event_mutation()
returns trigger language plpgsql set search_path='' as $$ begin raise exception 'Governance document audit events are append-only'; end; $$;
revoke all on function private.reject_governance_document_event_mutation() from public,anon,authenticated;
drop trigger if exists governance_document_events_immutable on makgotla.governance_document_events;
create trigger governance_document_events_immutable before update or delete on makgotla.governance_document_events for each row execute function private.reject_governance_document_event_mutation();

insert into makgotla.governance_document_events(document_id,authority_id,actor_id,event_type,new_status,version_number,event_details)
select d.id,d.authority_id,d.uploaded_by,'created',d.document_status,d.version_number,jsonb_build_object('baseline_imported',true,'title',d.title,'category',d.category)
from makgotla.governance_documents d
where not exists(select 1 from makgotla.governance_document_events e where e.document_id=d.id);

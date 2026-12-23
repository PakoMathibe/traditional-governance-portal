-- Applied in Supabase as succession_evidence_attachments,
-- succession_attachment_immutable_metadata and succession_attachment_audit.
create table makgotla.land_succession_attachments (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 evidence_id uuid not null references makgotla.land_succession_evidence(id),
 storage_path text not null unique,
 original_file_name text not null,
 mime_type text not null check(mime_type in ('application/pdf','image/jpeg','image/png')),
 size_bytes bigint not null check(size_bytes between 1 and 2097152),
 uploaded_by uuid not null references auth.users(id),
 uploaded_at timestamptz not null default now(),
 upload_status text not null default 'pending' check(upload_status in ('pending','available'))
);
alter table makgotla.land_succession_attachments enable row level security;
grant select,insert,update on makgotla.land_succession_attachments to authenticated;
create policy succession_attachment_read on makgotla.land_succession_attachments for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy succession_attachment_insert on makgotla.land_succession_attachments for insert to authenticated with check (private.has_authority_admin_access(authority_id) and uploaded_by=auth.uid() and upload_status='pending' and exists(select 1 from makgotla.land_succession_evidence e where e.id=evidence_id and e.authority_id=land_succession_attachments.authority_id and e.review_status='pending'));
create policy succession_attachment_finish on makgotla.land_succession_attachments for update to authenticated using (private.has_authority_admin_access(authority_id) and uploaded_by=auth.uid() and upload_status='pending') with check (private.has_authority_admin_access(authority_id) and uploaded_by=auth.uid() and upload_status='available');
create policy succession_attachment_storage_insert on storage.objects for insert to authenticated with check (bucket_id='makgotla-land-evidence' and exists(select 1 from makgotla.land_succession_attachments a where a.storage_path=name and a.uploaded_by=auth.uid() and a.upload_status='pending' and private.has_authority_admin_access(a.authority_id)));
create policy succession_attachment_storage_read on storage.objects for select to authenticated using (bucket_id='makgotla-land-evidence' and exists(select 1 from makgotla.land_succession_attachments a where a.storage_path=name and a.upload_status='available' and private.has_authority_admin_access(a.authority_id)));
create function private.guard_succession_attachment() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.id,new.authority_id,new.evidence_id,new.storage_path,new.original_file_name,new.mime_type,new.size_bytes,new.uploaded_by,new.uploaded_at) is distinct from (old.id,old.authority_id,old.evidence_id,old.storage_path,old.original_file_name,old.mime_type,old.size_bytes,old.uploaded_by,old.uploaded_at) or old.upload_status <> 'pending' or new.upload_status <> 'available' then raise exception 'Attachment metadata is immutable'; end if;
 return new;
end $$;
create trigger guard_succession_attachment before update on makgotla.land_succession_attachments for each row execute function private.guard_succession_attachment();
create trigger audit_succession_attachment after insert or update on makgotla.land_succession_attachments for each row execute function private.audit_land_succession_record();

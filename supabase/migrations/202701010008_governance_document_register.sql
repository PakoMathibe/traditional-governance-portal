create table if not exists makgotla.governance_documents (
  id uuid primary key default gen_random_uuid(),
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
  category text not null check (category in ('constitution','customary_instrument','policy','procedure','minutes','resolution','report','circular','other')),
  reference_number text,
  title text not null check (char_length(title) between 2 and 200),
  description text,
  document_status text not null default 'draft' check (document_status in ('draft','submitted','approved','published','archived','rejected')),
  version_number integer not null default 1 check (version_number > 0),
  storage_path text not null,
  original_file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  meeting_id uuid references makgotla.governance_meetings(id) on delete set null,
  resolution_id uuid references makgotla.governance_resolutions(id) on delete set null,
  body_id uuid references makgotla.governance_bodies(id) on delete set null,
  effective_date date,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint governance_documents_reference_unique unique(authority_id, reference_number),
  constraint governance_documents_storage_path_unique unique(storage_path)
);
create index if not exists governance_documents_authority_created_idx on makgotla.governance_documents(authority_id,created_at desc);
create index if not exists governance_documents_meeting_idx on makgotla.governance_documents(meeting_id) where meeting_id is not null;
create index if not exists governance_documents_resolution_idx on makgotla.governance_documents(resolution_id) where resolution_id is not null;
alter table makgotla.governance_documents enable row level security;
create policy governance_documents_admin_select on makgotla.governance_documents for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy governance_documents_admin_insert on makgotla.governance_documents for insert to authenticated with check (private.has_authority_admin_access(authority_id) and uploaded_by = (select auth.uid()));
create policy governance_documents_admin_update on makgotla.governance_documents for update to authenticated using (private.has_authority_admin_access(authority_id)) with check (private.has_authority_admin_access(authority_id));
grant select,insert,update on makgotla.governance_documents to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('makgotla-governance-records','makgotla-governance-records',false,10485760,
 array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy governance_records_admin_select on storage.objects for select to authenticated using (bucket_id='makgotla-governance-records' and private.has_authority_admin_access(((storage.foldername(name))[1])::uuid));
create policy governance_records_admin_insert on storage.objects for insert to authenticated with check (bucket_id='makgotla-governance-records' and private.has_authority_admin_access(((storage.foldername(name))[1])::uuid));
create policy governance_records_admin_delete on storage.objects for delete to authenticated using (bucket_id='makgotla-governance-records' and private.has_authority_admin_access(((storage.foldername(name))[1])::uuid));

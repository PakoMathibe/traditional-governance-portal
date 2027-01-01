create table makgotla.governance_meeting_pack_documents (
 id uuid primary key default gen_random_uuid(), authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 meeting_id uuid not null references makgotla.governance_meetings(id) on delete restrict, agenda_item_id uuid,
 document_id uuid not null references makgotla.governance_documents(id) on delete restrict,
 version_number integer not null check(version_number>0), document_title text not null check(char_length(btrim(document_title)) between 2 and 200),
 document_category text not null, original_file_name text not null, mime_type text not null,
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=10485760), storage_path text not null,
 attached_by uuid not null references auth.users(id) on delete restrict, attached_at timestamptz not null default now(),
 constraint governance_meeting_pack_agenda_scope_fk foreign key(agenda_item_id,authority_id,meeting_id) references makgotla.governance_meeting_agenda_items(id,authority_id,meeting_id) on delete restrict,
 constraint governance_meeting_pack_document_version_fk foreign key(document_id,version_number) references makgotla.governance_document_versions(document_id,version_number) on delete restrict,
 constraint governance_meeting_pack_unique_attachment unique(meeting_id,agenda_item_id,document_id,version_number)
);
create index governance_meeting_pack_meeting_order_idx on makgotla.governance_meeting_pack_documents(authority_id,meeting_id,agenda_item_id,attached_at);
alter table makgotla.governance_meeting_pack_documents enable row level security;
create policy governance_meeting_pack_admin_select on makgotla.governance_meeting_pack_documents for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_pack_admin_insert on makgotla.governance_meeting_pack_documents for insert to authenticated with check (
 attached_by=(select auth.uid()) and private.has_authority_admin_access(authority_id)
 and exists(select 1 from makgotla.governance_meetings m where m.id=meeting_id and m.authority_id=governance_meeting_pack_documents.authority_id and m.meeting_status in ('scheduled','held'))
 and exists(select 1 from makgotla.governance_documents d join makgotla.governance_document_versions v on v.document_id=d.id and v.version_number=d.version_number
 where d.id=document_id and d.authority_id=governance_meeting_pack_documents.authority_id and d.document_status in ('approved','published')
 and d.version_number=governance_meeting_pack_documents.version_number and v.storage_path=governance_meeting_pack_documents.storage_path
 and d.title=governance_meeting_pack_documents.document_title and d.category=governance_meeting_pack_documents.document_category
 and v.original_file_name=governance_meeting_pack_documents.original_file_name and v.mime_type=governance_meeting_pack_documents.mime_type and v.size_bytes=governance_meeting_pack_documents.size_bytes)
);
grant select,insert on makgotla.governance_meeting_pack_documents to authenticated;
revoke update,delete on makgotla.governance_meeting_pack_documents from authenticated;
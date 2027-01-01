drop policy if exists governance_meeting_pack_admin_insert on makgotla.governance_meeting_pack_documents;
create policy governance_meeting_pack_admin_insert on makgotla.governance_meeting_pack_documents
for insert to authenticated with check (
 attached_by=(select auth.uid())
 and private.has_authority_admin_access(governance_meeting_pack_documents.authority_id)
 and exists(select 1 from makgotla.governance_meetings m
   where m.id=governance_meeting_pack_documents.meeting_id
   and m.authority_id=governance_meeting_pack_documents.authority_id
   and m.meeting_status in ('scheduled','held'))
 and exists(select 1 from makgotla.governance_documents d
   join makgotla.governance_document_versions v on v.document_id=d.id and v.version_number=d.version_number
   where d.id=governance_meeting_pack_documents.document_id
   and d.authority_id=governance_meeting_pack_documents.authority_id
   and d.document_status in ('approved','published')
   and d.version_number=governance_meeting_pack_documents.version_number
   and v.storage_path=governance_meeting_pack_documents.storage_path
   and d.title=governance_meeting_pack_documents.document_title
   and d.category=governance_meeting_pack_documents.document_category
   and v.original_file_name=governance_meeting_pack_documents.original_file_name
   and v.mime_type=governance_meeting_pack_documents.mime_type
   and v.size_bytes=governance_meeting_pack_documents.size_bytes)
);

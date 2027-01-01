-- S32: document review decisions must be attributable and independent.
create or replace function private.check_document_review_decision()
returns trigger language plpgsql set search_path = '' as $$
declare author_id uuid;
begin
 if old.document_status = 'submitted' and new.document_status in ('approved','rejected') then
  select uploaded_by into author_id from makgotla.governance_document_versions
   where document_id=old.id and version_number=old.version_number;
  if auth.uid() is null or new.reviewed_by is distinct from auth.uid() or new.reviewed_at is null then
   raise exception 'A signed-in reviewer and review timestamp are required';
  end if;
  if author_id is null or author_id=auth.uid() or old.uploaded_by=auth.uid() then
   raise exception 'The uploader cannot review their own document';
  end if;
  if new.document_status='rejected' and coalesce(length(btrim(new.review_notes)),0)<5 then
   raise exception 'A rejection reason is required';
  end if;
 end if;
 return new;
end $$;
revoke all on function private.check_document_review_decision() from public, anon, authenticated;
drop trigger if exists document_review_decision on makgotla.governance_documents;
create trigger document_review_decision before update on makgotla.governance_documents
 for each row execute function private.check_document_review_decision();

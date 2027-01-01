create table makgotla.governance_meeting_pack_publications (
 id uuid primary key default gen_random_uuid(),authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 meeting_id uuid not null references makgotla.governance_meetings(id) on delete restrict,publication_number integer not null check(publication_number>0),
 meeting_title text not null,meeting_number text,starts_at timestamptz not null,ends_at timestamptz,venue text,agenda_text text,
 agenda_snapshot jsonb not null default '[]'::jsonb check(jsonb_typeof(agenda_snapshot)='array'),
 published_by uuid not null references auth.users(id) on delete restrict,published_at timestamptz not null default now(),
 unique(meeting_id,publication_number),unique(id,authority_id,meeting_id)
);
create index governance_meeting_pack_publications_meeting_idx on makgotla.governance_meeting_pack_publications(authority_id,meeting_id,publication_number desc);
create table makgotla.governance_meeting_pack_publication_documents (
 id uuid primary key default gen_random_uuid(),authority_id uuid not null,meeting_id uuid not null,publication_id uuid not null,
 source_pack_document_id uuid not null,document_id uuid not null references makgotla.governance_documents(id) on delete restrict,
 version_number integer not null check(version_number>0),document_title text not null,document_category text not null,
 original_file_name text not null,mime_type text not null,size_bytes bigint not null check(size_bytes>0 and size_bytes<=10485760),
 storage_path text not null,attached_at timestamptz not null,
 constraint governance_meeting_pack_publication_doc_scope_fk foreign key(publication_id,authority_id,meeting_id) references makgotla.governance_meeting_pack_publications(id,authority_id,meeting_id) on delete restrict,
 constraint governance_meeting_pack_publication_source_fk foreign key(source_pack_document_id) references makgotla.governance_meeting_pack_documents(id) on delete restrict,
 constraint governance_meeting_pack_publication_version_fk foreign key(document_id,version_number) references makgotla.governance_document_versions(document_id,version_number) on delete restrict,
 unique(publication_id,source_pack_document_id)
);
create index governance_meeting_pack_publication_docs_idx on makgotla.governance_meeting_pack_publication_documents(publication_id,document_title);
create table makgotla.governance_meeting_pack_publication_recipients (
 id uuid primary key default gen_random_uuid(),authority_id uuid not null,meeting_id uuid not null,publication_id uuid not null,
 invitation_id uuid not null references makgotla.meeting_invitations(id) on delete restrict,person_id uuid not null references makgotla.people(id) on delete restrict,
 response_at_publication text not null check(response_at_publication in ('pending','accepted','declined','tentative')),
 invited_at timestamptz not null,created_at timestamptz not null default now(),
 constraint governance_meeting_pack_publication_recipient_scope_fk foreign key(publication_id,authority_id,meeting_id) references makgotla.governance_meeting_pack_publications(id,authority_id,meeting_id) on delete restrict,
 unique(publication_id,invitation_id)
);
create index governance_meeting_pack_publication_recipients_person_idx on makgotla.governance_meeting_pack_publication_recipients(authority_id,person_id,publication_id);
alter table makgotla.governance_meeting_pack_publications enable row level security;
alter table makgotla.governance_meeting_pack_publication_documents enable row level security;
alter table makgotla.governance_meeting_pack_publication_recipients enable row level security;
create policy governance_meeting_pack_publications_admin_select on makgotla.governance_meeting_pack_publications for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_pack_publications_invitee_select on makgotla.governance_meeting_pack_publications for select to authenticated using(exists(select 1 from makgotla.governance_meeting_pack_publication_recipients r where r.publication_id=governance_meeting_pack_publications.id and private.is_verified_person(r.authority_id,r.person_id)));
create policy governance_meeting_pack_publications_admin_insert on makgotla.governance_meeting_pack_publications for insert to authenticated with check(private.has_authority_admin_access(authority_id) and published_by=(select auth.uid()));
create policy governance_meeting_pack_publication_docs_admin_select on makgotla.governance_meeting_pack_publication_documents for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_pack_publication_docs_invitee_select on makgotla.governance_meeting_pack_publication_documents for select to authenticated using(exists(select 1 from makgotla.governance_meeting_pack_publication_recipients r where r.publication_id=governance_meeting_pack_publication_documents.publication_id and private.is_verified_person(r.authority_id,r.person_id)));
create policy governance_meeting_pack_publication_docs_admin_insert on makgotla.governance_meeting_pack_publication_documents for insert to authenticated with check(private.has_authority_admin_access(authority_id));
create policy governance_meeting_pack_publication_recipients_admin_select on makgotla.governance_meeting_pack_publication_recipients for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_pack_publication_recipients_invitee_select on makgotla.governance_meeting_pack_publication_recipients for select to authenticated using(private.is_verified_person(authority_id,person_id));
create policy governance_meeting_pack_publication_recipients_admin_insert on makgotla.governance_meeting_pack_publication_recipients for insert to authenticated with check(private.has_authority_admin_access(authority_id));
grant select,insert on makgotla.governance_meeting_pack_publications,makgotla.governance_meeting_pack_publication_documents,makgotla.governance_meeting_pack_publication_recipients to authenticated;
revoke update,delete on makgotla.governance_meeting_pack_publications,makgotla.governance_meeting_pack_publication_documents,makgotla.governance_meeting_pack_publication_recipients from authenticated;
create or replace function makgotla.publish_meeting_pack(p_meeting_id uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_authority uuid;v_publication uuid;v_number integer;v_docs integer;
begin
 select m.authority_id into v_authority from makgotla.governance_meetings m where m.id=p_meeting_id and m.meeting_status in ('scheduled','held') and private.has_authority_admin_access(m.authority_id) for update;
 if v_authority is null then raise exception 'Meeting unavailable for publication';end if;
 select count(*) into v_docs from makgotla.governance_meeting_pack_documents p where p.authority_id=v_authority and p.meeting_id=p_meeting_id;
 if v_docs=0 then raise exception 'Add at least one approved paper before publishing';end if;
 select coalesce(max(p.publication_number),0)+1 into v_number from makgotla.governance_meeting_pack_publications p where p.meeting_id=p_meeting_id;
 insert into makgotla.governance_meeting_pack_publications(authority_id,meeting_id,publication_number,meeting_title,meeting_number,starts_at,ends_at,venue,agenda_text,agenda_snapshot,published_by)
 select m.authority_id,m.id,v_number,m.title,m.meeting_number,m.starts_at,m.ends_at,m.venue,m.agenda,
 coalesce((select jsonb_agg(jsonb_build_object('item_number',a.item_number,'title',a.title,'item_type',a.item_type,'lead_name',a.lead_name,'allocated_minutes',a.allocated_minutes,'item_status',a.item_status,'discussion_summary',a.discussion_summary,'decision_text',a.decision_text) order by a.item_number) from makgotla.governance_meeting_agenda_items a where a.authority_id=m.authority_id and a.meeting_id=m.id),'[]'::jsonb),(select auth.uid())
 from makgotla.governance_meetings m where m.id=p_meeting_id returning id into v_publication;
 insert into makgotla.governance_meeting_pack_publication_documents(authority_id,meeting_id,publication_id,source_pack_document_id,document_id,version_number,document_title,document_category,original_file_name,mime_type,size_bytes,storage_path,attached_at)
 select p.authority_id,p.meeting_id,v_publication,p.id,p.document_id,p.version_number,p.document_title,p.document_category,p.original_file_name,p.mime_type,p.size_bytes,p.storage_path,p.attached_at from makgotla.governance_meeting_pack_documents p where p.authority_id=v_authority and p.meeting_id=p_meeting_id;
 insert into makgotla.governance_meeting_pack_publication_recipients(authority_id,meeting_id,publication_id,invitation_id,person_id,response_at_publication,invited_at)
 select i.authority_id,i.meeting_id,v_publication,i.id,i.person_id,i.response,i.created_at from makgotla.meeting_invitations i where i.authority_id=v_authority and i.meeting_id=p_meeting_id;
 return v_publication;
end;$$;
revoke all on function makgotla.publish_meeting_pack(uuid) from public,anon;
grant execute on function makgotla.publish_meeting_pack(uuid) to authenticated;
create policy governance_records_published_pack_invitee_select on storage.objects for select to authenticated using(bucket_id='makgotla-governance-records' and exists(
 select 1 from makgotla.governance_meeting_pack_publication_documents d join makgotla.governance_meeting_pack_publication_recipients r on r.publication_id=d.publication_id
 where d.storage_path=objects.name and private.is_verified_person(r.authority_id,r.person_id)));

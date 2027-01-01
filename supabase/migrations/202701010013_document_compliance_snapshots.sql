-- S40: publication audience snapshots and requirement change history.
create table makgotla.document_compliance_snapshots (
 authority_id uuid not null references makgotla.traditional_authorities(id),
 document_id uuid not null references makgotla.governance_documents(id),
 version_number integer not null check(version_number>0),
 captured_at timestamptz not null default now(),
 primary key(document_id,version_number)
);
create table makgotla.document_compliance_audience (
 document_id uuid not null, version_number integer not null,
 person_id uuid not null references makgotla.people(id),
 primary key(document_id,version_number,person_id),
 foreign key(document_id,version_number) references makgotla.document_compliance_snapshots(document_id,version_number)
);
create table makgotla.document_requirement_history (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 document_id uuid not null references makgotla.governance_documents(id),
 version_number integer not null check(version_number>0),
 mandatory boolean not null,
 changed_by uuid references auth.users(id),
 changed_at timestamptz not null default now()
);
alter table makgotla.document_compliance_snapshots enable row level security;
alter table makgotla.document_compliance_audience enable row level security;
alter table makgotla.document_requirement_history enable row level security;
create policy compliance_snapshots_admin on makgotla.document_compliance_snapshots for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy compliance_audience_admin on makgotla.document_compliance_audience for select to authenticated using(exists(select 1 from makgotla.document_compliance_snapshots s where s.document_id=document_compliance_audience.document_id and s.version_number=document_compliance_audience.version_number));
create policy requirement_history_admin on makgotla.document_requirement_history for select to authenticated using(private.has_authority_admin_access(authority_id));
grant select on makgotla.document_compliance_snapshots,makgotla.document_compliance_audience,makgotla.document_requirement_history to authenticated;
create function private.capture_document_compliance() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.document_status='published' and old.document_status is distinct from 'published' then
  insert into makgotla.document_compliance_snapshots(authority_id,document_id,version_number)
  values(new.authority_id,new.id,new.version_number) on conflict do nothing;
  if found then
   insert into makgotla.document_compliance_audience(document_id,version_number,person_id)
   select distinct new.id,new.version_number,l.person_id from makgotla.person_account_links l
   where l.authority_id=new.authority_id and l.link_type='self' and l.verification_status='verified';
  end if;
 end if;
 return new;
end $$;
create trigger document_compliance_publication after update of document_status on makgotla.governance_documents
for each row execute function private.capture_document_compliance();
create function private.record_document_requirement() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into makgotla.document_requirement_history(authority_id,document_id,version_number,mandatory,changed_by)
  values(new.authority_id,new.document_id,new.version_number,new.mandatory,auth.uid());
 elsif new.mandatory is distinct from old.mandatory then
  insert into makgotla.document_requirement_history(authority_id,document_id,version_number,mandatory,changed_by)
  values(new.authority_id,new.document_id,new.version_number,new.mandatory,auth.uid());
 end if;
 return new;
end $$;
create trigger document_requirement_history after insert or update on makgotla.document_acknowledgement_requirements
for each row execute function private.record_document_requirement();
revoke all on function private.capture_document_compliance(),private.record_document_requirement() from public;

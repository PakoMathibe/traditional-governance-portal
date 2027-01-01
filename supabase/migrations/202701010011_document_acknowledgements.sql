create table makgotla.document_acknowledgement_requirements (
 authority_id uuid not null references makgotla.traditional_authorities(id),
 document_id uuid not null references makgotla.governance_documents(id),
 version_number integer not null check(version_number>0),
 mandatory boolean not null default false,
 primary key(document_id,version_number)
);
create table makgotla.document_acknowledgements (
 authority_id uuid not null references makgotla.traditional_authorities(id),
 document_id uuid not null references makgotla.governance_documents(id),
 version_number integer not null check(version_number>0),
 person_id uuid not null references makgotla.people(id),
 acknowledged_by uuid not null references auth.users(id),
 acknowledged_at timestamptz not null default now(),
 primary key(document_id,version_number,person_id)
);
alter table makgotla.document_acknowledgement_requirements enable row level security;
alter table makgotla.document_acknowledgements enable row level security;
create policy ack_requirements_admin on makgotla.document_acknowledgement_requirements for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy ack_records_admin on makgotla.document_acknowledgements for select to authenticated using (private.has_authority_admin_access(authority_id));
grant select on makgotla.document_acknowledgement_requirements,makgotla.document_acknowledgements to authenticated;
create function makgotla.set_document_acknowledgement(p_document uuid,p_version integer,p_mandatory boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare d makgotla.governance_documents%rowtype;
begin
 select * into d from makgotla.governance_documents where id=p_document for update;
 if not found or not private.has_authority_admin_access(d.authority_id) or d.document_status<>'published' or d.version_number<>p_version or p_mandatory is null then return false; end if;
 insert into makgotla.document_acknowledgement_requirements values(d.authority_id,d.id,p_version,p_mandatory)
 on conflict(document_id,version_number) do update set mandatory=excluded.mandatory;
 return true;
end $$;
create function makgotla.acknowledge_document(p_document uuid,p_version integer,p_person uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare d makgotla.governance_documents%rowtype;
begin
 if auth.uid() is null then return false; end if;
 select * into d from makgotla.governance_documents where id=p_document for update;
 if not found or d.document_status<>'published' or d.version_number<>p_version then return false; end if;
 if not exists(select 1 from makgotla.person_account_links l where l.authority_id=d.authority_id and l.person_id=p_person and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified') then return false; end if;
 insert into makgotla.document_acknowledgements(authority_id,document_id,version_number,person_id,acknowledged_by)
 values(d.authority_id,d.id,p_version,p_person,auth.uid()) on conflict do nothing;
 return true;
end $$;
create function makgotla.my_document_acknowledgements() returns table(document_id uuid,version_number integer,person_id uuid,mandatory boolean,acknowledged_at timestamptz)
language sql stable security definer set search_path='' as $$
 select d.id,d.version_number,l.person_id,coalesce(r.mandatory,false),a.acknowledged_at
 from makgotla.person_account_links l join makgotla.governance_documents d on d.authority_id=l.authority_id and d.document_status='published'
 left join makgotla.document_acknowledgement_requirements r on r.document_id=d.id and r.version_number=d.version_number
 left join makgotla.document_acknowledgements a on a.document_id=d.id and a.version_number=d.version_number and a.person_id=l.person_id
 where l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified'
$$;
revoke all on function makgotla.set_document_acknowledgement(uuid,integer,boolean),makgotla.acknowledge_document(uuid,integer,uuid),makgotla.my_document_acknowledgements() from public;
grant execute on function makgotla.set_document_acknowledgement(uuid,integer,boolean),makgotla.acknowledge_document(uuid,integer,uuid),makgotla.my_document_acknowledgements() to authenticated;

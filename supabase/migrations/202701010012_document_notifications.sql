create table makgotla.document_notifications (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 document_id uuid not null references makgotla.governance_documents(id),
 version_number integer not null check(version_number>0),
 person_id uuid not null references makgotla.people(id),
 event_type text not null check(event_type in ('published','reminder')),
 created_at timestamptz not null default now(), read_at timestamptz
);
create index document_notifications_person_idx on makgotla.document_notifications(person_id,created_at desc);
create index document_notifications_document_idx on makgotla.document_notifications(document_id,version_number);
create unique index document_notification_publication_unique on makgotla.document_notifications(document_id,version_number,person_id) where event_type='published';
alter table makgotla.document_notifications enable row level security;
create policy document_notifications_admin on makgotla.document_notifications for select to authenticated using (private.has_authority_admin_access(authority_id));
grant select on makgotla.document_notifications to authenticated;
create function private.notify_document_publication() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.document_status='published' and old.document_status is distinct from 'published' then
 insert into makgotla.document_notifications(authority_id,document_id,version_number,person_id,event_type)
 select distinct new.authority_id,new.id,new.version_number,l.person_id,'published'
 from makgotla.person_account_links l where l.authority_id=new.authority_id and l.link_type='self' and l.verification_status='verified'
 on conflict do nothing;
 end if;
 return new;
end $$;
create trigger document_publication_notifications after update of document_status on makgotla.governance_documents for each row execute function private.notify_document_publication();
create function makgotla.remind_document_acknowledgements(p_document uuid,p_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare d makgotla.governance_documents%rowtype; n integer;
begin
 select * into d from makgotla.governance_documents where id=p_document for update;
 if not found or not private.has_authority_admin_access(d.authority_id) or d.document_status<>'published' or d.version_number<>p_version then return -1; end if;
 if not exists(select 1 from makgotla.document_acknowledgement_requirements r where r.document_id=d.id and r.version_number=p_version and r.mandatory) then return -1; end if;
 insert into makgotla.document_notifications(authority_id,document_id,version_number,person_id,event_type)
 select distinct d.authority_id,d.id,p_version,l.person_id,'reminder'
 from makgotla.person_account_links l where l.authority_id=d.authority_id and l.link_type='self' and l.verification_status='verified'
 and not exists(select 1 from makgotla.document_acknowledgements a where a.document_id=d.id and a.version_number=p_version and a.person_id=l.person_id);
 get diagnostics n=row_count; return n;
end $$;
create function makgotla.my_document_notifications() returns table(id uuid,document_id uuid,version_number integer,event_type text,title text,created_at timestamptz,read_at timestamptz)
language sql stable security definer set search_path='' as $$
 select n.id,n.document_id,n.version_number,n.event_type,d.title,n.created_at,n.read_at
 from makgotla.document_notifications n join makgotla.governance_documents d on d.id=n.document_id and d.authority_id=n.authority_id and d.document_status='published' and d.version_number=n.version_number
 where exists(select 1 from makgotla.person_account_links l where l.authority_id=n.authority_id and l.person_id=n.person_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified')
 order by n.created_at desc limit 100
$$;
create function makgotla.read_document_notification(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update makgotla.document_notifications n set read_at=coalesce(n.read_at,now())
 where n.id=p_id and exists(select 1 from makgotla.person_account_links l where l.authority_id=n.authority_id and l.person_id=n.person_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified');
 return found;
end $$;
revoke all on function private.notify_document_publication() from public;
revoke all on function makgotla.remind_document_acknowledgements(uuid,integer),makgotla.my_document_notifications(),makgotla.read_document_notification(uuid) from public;
grant execute on function makgotla.remind_document_acknowledgements(uuid,integer),makgotla.my_document_notifications(),makgotla.read_document_notification(uuid) to authenticated;

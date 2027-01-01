-- S78: opt-in hourly processing; no editions enabled by default.
alter table makgotla.pack_escalation_settings add column automation_enabled boolean not null default false;
alter table makgotla.pack_escalation_history alter column actor_user_id drop not null;
alter table makgotla.pack_escalation_history add column processing_mode text not null default 'manual' check(processing_mode in ('manual','scheduled'));
create table makgotla.pack_escalation_runs (
 id uuid primary key default gen_random_uuid(), authority_id uuid not null references makgotla.traditional_authorities(id),
 publication_id uuid not null references makgotla.governance_meeting_pack_publications(id),
 started_at timestamptz not null default now(), outcome text not null check(outcome in ('completed','failed')),
 notifications_created integer not null default 0
);
alter table makgotla.pack_escalation_runs enable row level security;
revoke all on makgotla.pack_escalation_runs from anon,authenticated;
grant select on makgotla.pack_escalation_runs to authenticated;
create policy pack_runs_read on makgotla.pack_escalation_runs for select to authenticated using(private.has_authority_admin_access(authority_id));
create function makgotla.set_pack_automation(p_id uuid,p_enabled boolean) returns void language plpgsql security definer set search_path='' as $$
declare s makgotla.pack_escalation_settings%rowtype;
begin
 select * into s from makgotla.pack_escalation_settings where publication_id=p_id;
 if not found or auth.uid() is null or not private.has_authority_admin_access(s.authority_id) then raise exception 'Unavailable'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text,0));
 if p_enabled is null or (p_enabled and not s.enabled) then raise exception 'Enable escalation rules first'; end if;
 update makgotla.pack_escalation_settings set automation_enabled=p_enabled,updated_by=auth.uid(),updated_at=now() where publication_id=p_id;
end $$;
revoke all on function makgotla.set_pack_automation(uuid,boolean) from public,anon;
grant execute on function makgotla.set_pack_automation(uuid,boolean) to authenticated;
create function private.process_pack_escalations() returns void language plpgsql security definer set search_path='' as $$
declare s record; p makgotla.governance_meeting_pack_publications%rowtype; r uuid; n integer; total integer; inserted integer;
begin
 for s in select publication_id from makgotla.pack_escalation_settings where automation_enabled and enabled and deadline<=now() loop
 begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(s.publication_id::text,0));
 select * into s from makgotla.pack_escalation_settings where publication_id=s.publication_id and automation_enabled and enabled and deadline<=now();
 if not found then continue; end if;
 select * into p from makgotla.governance_meeting_pack_publications where id=s.publication_id;
 if not found or exists(select 1 from makgotla.governance_meeting_pack_publication_events e where e.publication_id=p.id and e.event_type in ('withdrawn','superseded')) then continue; end if;
 select count(distinct x.person_id) into n from makgotla.governance_meeting_pack_publication_recipients x where x.publication_id=p.id and x.authority_id=p.authority_id and
 (not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='receipt_acknowledged') or exists(select 1 from makgotla.governance_meeting_pack_publication_documents d where d.publication_id=p.id and d.acknowledgement_required and not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='document_acknowledged' and a.publication_document_id=d.id)));
 total:=0;
 if n>0 then
 for r in select distinct x from unnest(s.recipient_ids) x where exists(select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id and l.person_id=x and l.link_type='self' and l.verification_status='verified') and not exists(select 1 from makgotla.pack_escalation_history h where h.publication_id=p.id and h.recipient_id=x and h.created_at>now()-make_interval(hours=>s.cooldown_hours)) loop
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message) values(p.authority_id,r,'meeting_update',p.id,'pack_escalation','Meeting pack acknowledgement escalation',n||' recipients have outstanding acknowledgements for '||p.meeting_title||' edition '||p.publication_number||'.');
 get diagnostics inserted=row_count;
 insert into makgotla.pack_escalation_history(publication_id,authority_id,recipient_id,actor_user_id,outstanding_count,notification_created,processing_mode) values(p.id,p.authority_id,r,null,n,inserted>0,'scheduled');
 total:=total+inserted;
 end loop;
 end if;
 insert into makgotla.pack_escalation_runs(authority_id,publication_id,outcome,notifications_created) values(p.authority_id,p.id,'completed',total);
 exception when others then
 insert into makgotla.pack_escalation_runs(authority_id,publication_id,outcome) select authority_id,publication_id,'failed' from makgotla.pack_escalation_settings where publication_id=s.publication_id;
 end;
 end loop;
end $$;
revoke all on function private.process_pack_escalations() from public,anon,authenticated;
select cron.schedule('makgotla-pack-escalation-hourly','0 * * * *','select private.process_pack_escalations()');
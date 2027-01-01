-- S76: controlled in-app follow-up for outstanding pack acknowledgements.
alter table makgotla.governance_workflow_notification_rules drop constraint governance_workflow_notification_rules_event_type_check;
alter table makgotla.governance_workflow_notification_rules add constraint governance_workflow_notification_rules_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn','pack_reminder'));
alter table makgotla.governance_workflow_notification_preferences drop constraint governance_workflow_notification_preferences_event_type_check;
alter table makgotla.governance_workflow_notification_preferences add constraint governance_workflow_notification_preferences_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn','pack_reminder'));
create table makgotla.governance_meeting_pack_reminders (
 id uuid primary key default gen_random_uuid(), authority_id uuid not null references makgotla.traditional_authorities(id),
 publication_id uuid not null references makgotla.governance_meeting_pack_publications(id),
 person_id uuid not null references makgotla.people(id), actor_user_id uuid not null,
 created_at timestamptz not null default now(), notification_created boolean not null,
 unique(publication_id,person_id,created_at)
);
alter table makgotla.governance_meeting_pack_reminders enable row level security;
revoke all on makgotla.governance_meeting_pack_reminders from anon,authenticated;
grant select on makgotla.governance_meeting_pack_reminders to authenticated;
create policy reminder_admin_read on makgotla.governance_meeting_pack_reminders for select to authenticated using(private.has_authority_admin_access(authority_id));
create function makgotla.send_meeting_pack_reminders(p_publication uuid) returns integer language plpgsql security definer set search_path='' as $$
declare p makgotla.governance_meeting_pack_publications%rowtype; r record; n integer:=0; inserted integer;
begin
 select * into p from makgotla.governance_meeting_pack_publications where id=p_publication;
 if not found or auth.uid() is null or not private.has_authority_admin_access(p.authority_id) then raise exception 'Publication unavailable'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p.id::text,0));
 if exists(select 1 from makgotla.governance_meeting_pack_publication_events e where e.publication_id=p.id and e.event_type in ('withdrawn','superseded')) then raise exception 'Edition is no longer active'; end if;
 for r in select distinct x.person_id from makgotla.governance_meeting_pack_publication_recipients x
 where x.publication_id=p.id and x.authority_id=p.authority_id
 and exists(select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id and l.person_id=x.person_id and l.link_type='self' and l.verification_status='verified')
 and (not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='receipt_acknowledged')
 or exists(select 1 from makgotla.governance_meeting_pack_publication_documents d where d.publication_id=p.id and d.acknowledgement_required and not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='document_acknowledged' and a.publication_document_id=d.id)))
 and not exists(select 1 from makgotla.governance_meeting_pack_reminders m where m.publication_id=p.id and m.person_id=x.person_id and m.created_at>now()-interval '24 hours')
 loop
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 values(p.authority_id,r.person_id,'meeting_update',p.id,'pack_reminder','Meeting pack acknowledgement reminder','Please review and acknowledge the outstanding items for edition '||p.publication_number||' of '||p.meeting_title||'.');
 get diagnostics inserted=row_count;
 insert into makgotla.governance_meeting_pack_reminders(authority_id,publication_id,person_id,actor_user_id,notification_created) values(p.authority_id,p.id,r.person_id,auth.uid(),inserted>0);
 n:=n+inserted;
 end loop;
 return n;
end $$;
revoke all on function makgotla.send_meeting_pack_reminders(uuid) from public,anon;
grant execute on function makgotla.send_meeting_pack_reminders(uuid) to authenticated;

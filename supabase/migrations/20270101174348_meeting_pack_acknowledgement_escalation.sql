-- S77: per-edition acknowledgement escalation settings and history.
alter table makgotla.governance_workflow_notification_rules drop constraint governance_workflow_notification_rules_event_type_check;
alter table makgotla.governance_workflow_notification_rules add constraint governance_workflow_notification_rules_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn','pack_reminder','pack_escalation'));
alter table makgotla.governance_workflow_notification_preferences drop constraint governance_workflow_notification_preferences_event_type_check;
alter table makgotla.governance_workflow_notification_preferences add constraint governance_workflow_notification_preferences_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn','pack_reminder','pack_escalation'));
create table makgotla.pack_escalation_settings (
 publication_id uuid primary key references makgotla.governance_meeting_pack_publications(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 deadline timestamptz not null, cooldown_hours integer not null check(cooldown_hours between 1 and 720),
 enabled boolean not null, recipient_ids uuid[] not null default '{}', updated_by uuid not null, updated_at timestamptz not null default now()
);
create table makgotla.pack_escalation_history (
 id uuid primary key default gen_random_uuid(), publication_id uuid not null references makgotla.governance_meeting_pack_publications(id),
 authority_id uuid not null references makgotla.traditional_authorities(id), recipient_id uuid not null references makgotla.people(id),
 actor_user_id uuid not null, created_at timestamptz not null default now(), outstanding_count integer not null, notification_created boolean not null
);
alter table makgotla.pack_escalation_settings enable row level security;
alter table makgotla.pack_escalation_history enable row level security;
revoke all on makgotla.pack_escalation_settings,makgotla.pack_escalation_history from anon,authenticated;
grant select on makgotla.pack_escalation_settings,makgotla.pack_escalation_history to authenticated;
create policy pack_escalation_settings_read on makgotla.pack_escalation_settings for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy pack_escalation_history_read on makgotla.pack_escalation_history for select to authenticated using(private.has_authority_admin_access(authority_id));
create function makgotla.configure_pack_escalation(p_id uuid,p_deadline timestamptz,p_hours integer,p_enabled boolean,p_recipients uuid[]) returns void language plpgsql security definer set search_path='' as $$
declare p makgotla.governance_meeting_pack_publications%rowtype;
begin
 select * into p from makgotla.governance_meeting_pack_publications where id=p_id;
 if not found or auth.uid() is null or not private.has_authority_admin_access(p.authority_id) then raise exception 'Unavailable'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p.id::text,0));
 if p_deadline is null or p_deadline<p.published_at or p_hours is null or p_hours not between 1 and 720 or p_enabled is null or p_recipients is null or cardinality(p_recipients)>50 or (p_enabled and cardinality(p_recipients)=0) then raise exception 'Invalid settings'; end if;
 if exists(select 1 from unnest(p_recipients) x where x is null or not exists(select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id and l.person_id=x and l.link_type='self' and l.verification_status='verified')) then raise exception 'Invalid recipient'; end if;
 insert into makgotla.pack_escalation_settings(publication_id,authority_id,deadline,cooldown_hours,enabled,recipient_ids,updated_by) values(p.id,p.authority_id,p_deadline,p_hours,p_enabled,p_recipients,auth.uid())
 on conflict(publication_id) do update set deadline=excluded.deadline,cooldown_hours=excluded.cooldown_hours,enabled=excluded.enabled,recipient_ids=excluded.recipient_ids,updated_by=excluded.updated_by,updated_at=now();
end $$;
create function makgotla.run_pack_escalation(p_id uuid) returns integer language plpgsql security definer set search_path='' as $$
declare p makgotla.governance_meeting_pack_publications%rowtype; s makgotla.pack_escalation_settings%rowtype; n integer; r uuid; inserted integer; total integer:=0;
begin
 select * into p from makgotla.governance_meeting_pack_publications where id=p_id;
 if not found or auth.uid() is null or not private.has_authority_admin_access(p.authority_id) then raise exception 'Unavailable'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p.id::text,0));
 select * into s from makgotla.pack_escalation_settings where publication_id=p.id;
 if not found or not s.enabled or now()<s.deadline or exists(select 1 from makgotla.governance_meeting_pack_publication_events e where e.publication_id=p.id and e.event_type in ('withdrawn','superseded')) then raise exception 'Not eligible'; end if;
 select count(distinct x.person_id) into n from makgotla.governance_meeting_pack_publication_recipients x where x.publication_id=p.id and x.authority_id=p.authority_id and
 (not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='receipt_acknowledged') or exists(select 1 from makgotla.governance_meeting_pack_publication_documents d where d.publication_id=p.id and d.acknowledgement_required and not exists(select 1 from makgotla.governance_meeting_pack_acknowledgement_events a where a.publication_id=p.id and a.person_id=x.person_id and a.event_type='document_acknowledged' and a.publication_document_id=d.id)));
 if n=0 then return 0; end if;
 for r in select distinct x from unnest(s.recipient_ids) x where exists(select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id and l.person_id=x and l.link_type='self' and l.verification_status='verified') and not exists(select 1 from makgotla.pack_escalation_history h where h.publication_id=p.id and h.recipient_id=x and h.created_at>now()-make_interval(hours=>s.cooldown_hours))
 loop
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message) values(p.authority_id,r,'meeting_update',p.id,'pack_escalation','Meeting pack acknowledgement escalation',n||' recipients have outstanding acknowledgements for '||p.meeting_title||' edition '||p.publication_number||'.');
 get diagnostics inserted=row_count;
 insert into makgotla.pack_escalation_history(publication_id,authority_id,recipient_id,actor_user_id,outstanding_count,notification_created) values(p.id,p.authority_id,r,auth.uid(),n,inserted>0);
 total:=total+inserted;
 end loop;
 return total;
end $$;
revoke all on function makgotla.configure_pack_escalation(uuid,timestamptz,integer,boolean,uuid[]),makgotla.run_pack_escalation(uuid) from public,anon;
grant execute on function makgotla.configure_pack_escalation(uuid,timestamptz,integer,boolean,uuid[]),makgotla.run_pack_escalation(uuid) to authenticated;
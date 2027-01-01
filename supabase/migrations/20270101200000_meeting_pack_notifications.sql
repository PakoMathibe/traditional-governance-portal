-- S73: in-app meeting pack notifications using the existing governance inbox.
alter table makgotla.governance_workflow_notification_rules drop constraint governance_workflow_notification_rules_event_type_check;
alter table makgotla.governance_workflow_notification_rules add constraint governance_workflow_notification_rules_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn'));
alter table makgotla.governance_workflow_notification_preferences drop constraint governance_workflow_notification_preferences_event_type_check;
alter table makgotla.governance_workflow_notification_preferences add constraint governance_workflow_notification_preferences_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder','pack_published','pack_superseded','pack_corrected','pack_withdrawn'));
create function private.notify_meeting_pack_recipient() returns trigger language plpgsql security definer set search_path='' as $$
declare p makgotla.governance_meeting_pack_publications%rowtype;
begin
 select * into p from makgotla.governance_meeting_pack_publications where id=new.publication_id and authority_id=new.authority_id;
 if not found then return new; end if;
 if exists(select 1 from makgotla.person_account_links l where l.authority_id=new.authority_id and l.person_id=new.person_id and l.link_type='self' and l.verification_status='verified') then
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 values(new.authority_id,new.person_id,'meeting_update',p.id,'pack_published','Meeting pack published: '||p.meeting_title,'Edition '||p.publication_number||' is available for "'||p.meeting_title||'". Open the meeting pack to review it.');
 end if;
 return new;
end $$;
create trigger governance_meeting_pack_recipient_notification after insert on makgotla.governance_meeting_pack_publication_recipients for each row execute function private.notify_meeting_pack_recipient();
create function private.notify_meeting_pack_change() returns trigger language plpgsql security definer set search_path='' as $$
declare p makgotla.governance_meeting_pack_publications%rowtype; v_event text; v_label text;
begin
 select * into p from makgotla.governance_meeting_pack_publications where id=new.publication_id and authority_id=new.authority_id;
 if not found then return new; end if;
 v_event:=case new.event_type when 'superseded' then 'pack_superseded' when 'correction_note' then 'pack_corrected' when 'withdrawn' then 'pack_withdrawn' end;
 v_label:=case new.event_type when 'superseded' then 'Superseded' when 'correction_note' then 'Correction note added' when 'withdrawn' then 'Withdrawn' end;
 if v_event is null then return new; end if;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 select distinct r.authority_id,r.person_id,'meeting_update',p.id,v_event,'Meeting pack '||lower(v_label)||': '||p.meeting_title,
 'Edition '||p.publication_number||' of "'||p.meeting_title||'": '||v_label||'. Review the meeting pack for details.'
 from makgotla.governance_meeting_pack_publication_recipients r
 where r.publication_id=p.id and r.authority_id=new.authority_id
 and exists(select 1 from makgotla.person_account_links l where l.authority_id=r.authority_id and l.person_id=r.person_id and l.link_type='self' and l.verification_status='verified');
 return new;
end $$;
create trigger governance_meeting_pack_change_notification after insert on makgotla.governance_meeting_pack_publication_events for each row execute function private.notify_meeting_pack_change();
revoke all on function private.notify_meeting_pack_recipient(),private.notify_meeting_pack_change() from public,anon,authenticated;

alter table makgotla.governance_workflow_notification_rules
 drop constraint governance_workflow_notification_rules_event_type_check;
alter table makgotla.governance_workflow_notification_rules
 add constraint governance_workflow_notification_rules_event_type_check
 check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response'));
alter table makgotla.governance_workflow_notification_preferences
 drop constraint governance_workflow_notification_preferences_event_type_check;
alter table makgotla.governance_workflow_notification_preferences
 add constraint governance_workflow_notification_preferences_event_type_check
 check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response'));
create or replace function private.notify_meeting_rsvp_response()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_meeting makgotla.governance_meetings%rowtype;v_invitee_name text;v_response_label text;
begin
 if new.response not in ('accepted','declined','tentative') or old.response is not distinct from new.response or new.responded_at is null then return new; end if;
 select * into v_meeting from makgotla.governance_meetings m where m.id=new.meeting_id and m.authority_id=new.authority_id;
 if not found or v_meeting.created_by is null then return new; end if;
 select concat_ws(' ',nullif(p.legal_first_name,''),nullif(p.legal_surname,'')) into v_invitee_name
 from makgotla.people p where p.id=new.person_id and p.authority_id=new.authority_id;
 v_invitee_name:=coalesce(nullif(v_invitee_name,''),'An invited person');
 v_response_label:=case new.response when 'accepted' then 'accepted' when 'declined' then 'declined' else 'responded as tentative' end;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 select distinct new.authority_id,l.person_id,'meeting_invitation',new.id,'rsvp_response',
  'Meeting RSVP: '||v_invitee_name,
  v_invitee_name||' '||v_response_label||' the invitation to "'||v_meeting.title||'".'
 from makgotla.person_account_links l
 where l.user_id=v_meeting.created_by and l.authority_id=new.authority_id
  and l.link_type='self' and l.verification_status='verified' and l.person_id<>new.person_id;
 return new;
end $$;
create trigger governance_meeting_rsvp_response_notification
 after update of response on makgotla.meeting_invitations for each row
 when(old.response is distinct from new.response)
 execute function private.notify_meeting_rsvp_response();
revoke all on function private.notify_meeting_rsvp_response() from public,anon,authenticated;

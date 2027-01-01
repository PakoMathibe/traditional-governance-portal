alter table makgotla.governance_meetings
 add column if not exists rsvp_deadline_at timestamptz,
 add column if not exists rsvp_reminders_enabled boolean not null default false;
do $$
begin
 if not exists(select 1 from pg_constraint where conrelid='makgotla.governance_meetings'::regclass and conname='governance_meetings_rsvp_deadline_before_start_check') then
  alter table makgotla.governance_meetings add constraint governance_meetings_rsvp_deadline_before_start_check check(rsvp_deadline_at is null or rsvp_deadline_at<starts_at);
 end if;
 if not exists(select 1 from pg_constraint where conrelid='makgotla.governance_meetings'::regclass and conname='governance_meetings_rsvp_reminder_requires_deadline_check') then
  alter table makgotla.governance_meetings add constraint governance_meetings_rsvp_reminder_requires_deadline_check check(not rsvp_reminders_enabled or rsvp_deadline_at is not null);
 end if;
end $$;
create index if not exists governance_meetings_rsvp_deadline_idx on makgotla.governance_meetings(rsvp_deadline_at) where meeting_status='scheduled' and rsvp_reminders_enabled=true;
create index if not exists governance_workflow_notifications_rsvp_reminder_idx on makgotla.governance_workflow_notifications(authority_id,source_id,created_at desc) where event_type='rsvp_reminder';
alter table makgotla.governance_workflow_notification_rules drop constraint governance_workflow_notification_rules_event_type_check;
alter table makgotla.governance_workflow_notification_rules add constraint governance_workflow_notification_rules_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder'));
alter table makgotla.governance_workflow_notification_preferences drop constraint governance_workflow_notification_preferences_event_type_check;
alter table makgotla.governance_workflow_notification_preferences add constraint governance_workflow_notification_preferences_event_type_check check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated','rsvp_response','rsvp_reminder'));
create or replace function private.dispatch_meeting_rsvp_reminders()
returns integer language plpgsql security definer set search_path='' as $$
declare v_count integer:=0;v_notification_id uuid;r record;
begin
 for r in
  select i.id as invitation_id,i.authority_id,i.person_id,m.title,m.rsvp_deadline_at,
   coalesce(nullif(trim(concat_ws(' ',p.legal_first_name,p.legal_surname)),''),'A community member') as invitee_name
  from makgotla.meeting_invitations i
  join makgotla.governance_meetings m on m.id=i.meeting_id and m.authority_id=i.authority_id
  join makgotla.people p on p.id=i.person_id and p.authority_id=i.authority_id
  where i.response='pending' and i.created_at<=now()-interval '24 hours'
   and m.meeting_status='scheduled' and m.rsvp_reminders_enabled=true
   and m.rsvp_deadline_at>now() and m.rsvp_deadline_at<=now()+interval '72 hours'
   and exists(select 1 from makgotla.person_account_links l where l.authority_id=i.authority_id and l.person_id=i.person_id and l.link_type='self' and l.verification_status='verified')
   and coalesce((select nr.is_enabled from makgotla.governance_workflow_notification_rules nr where nr.authority_id=i.authority_id and nr.event_type='rsvp_reminder'),true)=true
   and coalesce((select np.enabled from makgotla.governance_workflow_notification_preferences np where np.authority_id=i.authority_id and np.person_id=i.person_id and np.event_type='rsvp_reminder'),true)=true
   and not exists(select 1 from makgotla.governance_workflow_notifications n where n.authority_id=i.authority_id and n.source_type='meeting_invitation' and n.source_id=i.id and n.event_type='rsvp_reminder' and n.created_at>now()-interval '24 hours')
 loop
  v_notification_id:=null;
  insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
  values(r.authority_id,r.person_id,'meeting_invitation',r.invitation_id,'rsvp_reminder','Meeting response requested: '||r.title,
   'Your response to "'||r.title||'" is still outstanding. Please respond by '||to_char(r.rsvp_deadline_at at time zone 'Africa/Johannesburg','DD Mon YYYY, HH24:MI')||' (South African time).')
  returning id into v_notification_id;
  if v_notification_id is not null then v_count:=v_count+1;end if;
 end loop;
 return v_count;
end $$;
revoke all on function private.dispatch_meeting_rsvp_reminders() from public,anon,authenticated;
do $$ begin
 if not exists(select 1 from cron.job where jobname='makgotla-meeting-rsvp-reminders') then
  perform cron.schedule('makgotla-meeting-rsvp-reminders','30 5 * * *','select private.dispatch_meeting_rsvp_reminders();');
 end if;
end $$;

create table makgotla.governance_workflow_notifications (
 id uuid primary key default gen_random_uuid(), authority_id uuid not null references makgotla.traditional_authorities(id),
 person_id uuid not null references makgotla.people(id), source_type text not null check(source_type in ('meeting_invitation','meeting_update','resolution_action')),
 source_id uuid not null, event_type text not null, title text not null, message text not null, created_at timestamptz not null default now(), read_at timestamptz
);
create index governance_workflow_notifications_recipient_idx on makgotla.governance_workflow_notifications(authority_id,person_id,created_at desc);
alter table makgotla.governance_workflow_notifications enable row level security;
create policy governance_workflow_notifications_read on makgotla.governance_workflow_notifications for select to authenticated using(private.is_verified_person(authority_id,person_id));
create policy governance_workflow_notifications_ack on makgotla.governance_workflow_notifications for update to authenticated using(private.is_verified_person(authority_id,person_id)) with check(private.is_verified_person(authority_id,person_id));
grant select,update on makgotla.governance_workflow_notifications to authenticated;
create function private.notify_meeting_invitation() returns trigger language plpgsql security definer set search_path='' as $$
declare m makgotla.governance_meetings%rowtype;
begin
 select * into m from makgotla.governance_meetings where id=new.meeting_id and authority_id=new.authority_id;
 if not found then return new; end if;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 values(new.authority_id,new.person_id,'meeting_invitation',new.id,'invited','Meeting invitation: '||m.title,'You have been invited to '||m.title||' on '||to_char(m.starts_at at time zone 'Africa/Johannesburg','DD Mon YYYY HH24:MI')||coalesce(' at '||m.venue,'')||'.');
 return new;
end $$;
create trigger governance_meeting_invitation_notification after insert on makgotla.meeting_invitations for each row execute function private.notify_meeting_invitation();
create function private.notify_meeting_invitation_changes() returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text; v_message text; v_event text;
begin
 if new.meeting_status is distinct from old.meeting_status then
  v_event:=case when new.meeting_status='cancelled' then 'cancelled' else 'status_changed' end;
  v_title:=case when new.meeting_status='cancelled' then 'Meeting cancelled: ' else 'Meeting update: ' end||new.title;
  v_message:='The meeting "'||new.title||'" is now '||replace(new.meeting_status,'_',' ')||'.';
 elsif new.starts_at is distinct from old.starts_at or new.venue is distinct from old.venue then
  v_event:='rescheduled'; v_title:='Meeting details changed: '||new.title;
  v_message:='The meeting "'||new.title||'" has updated date, time or venue details. Please review your invitation.';
 else return new; end if;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 select i.authority_id,i.person_id,'meeting_update',i.id,v_event,v_title,v_message from makgotla.meeting_invitations i where i.meeting_id=new.id and i.authority_id=new.authority_id;
 return new;
end $$;
create trigger governance_meeting_update_notifications after update of meeting_status,starts_at,venue on makgotla.governance_meetings for each row execute function private.notify_meeting_invitation_changes();
create function private.notify_resolution_action_assignment() returns trigger language plpgsql security definer set search_path='' as $$
declare p uuid; r makgotla.governance_resolutions%rowtype;
begin
 if new.assigned_to_membership_id is null then return new; end if;
 select bm.person_id into p from makgotla.governance_body_memberships bm where bm.id=new.assigned_to_membership_id and bm.authority_id=new.authority_id and bm.membership_status='active' and (bm.ends_at is null or bm.ends_at>now());
 if p is null then return new; end if;
 select * into r from makgotla.governance_resolutions where id=new.resolution_id and authority_id=new.authority_id;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 values(new.authority_id,p,'resolution_action',new.id,'assigned','Resolution action assigned: '||new.title,'You have been assigned an action under resolution '||coalesce(r.resolution_number,'')||'. Due date: '||coalesce(to_char(new.due_date,'DD Mon YYYY'),'not set')||'.');
 return new;
end $$;
create trigger governance_resolution_action_assignment_notification after insert on makgotla.governance_resolution_actions for each row execute function private.notify_resolution_action_assignment();
create function private.notify_resolution_action_progress() returns trigger language plpgsql security definer set search_path='' as $$
declare p uuid;
begin
 select bm.person_id into p from makgotla.governance_body_memberships bm where bm.id=new.assigned_to_membership_id and bm.authority_id=new.authority_id;
 if p is null then return new; end if;
 insert into makgotla.governance_workflow_notifications(authority_id,person_id,source_type,source_id,event_type,title,message)
 values(new.authority_id,p,'resolution_action',new.id,'progress_updated','Resolution action updated: '||new.title,'Progress is now '||new.progress_percent||'% ('||replace(new.action_status,'_',' ')||').');
 return new;
end $$;
create trigger governance_resolution_action_progress_notification after update of action_status,progress_percent,progress_note on makgotla.governance_resolution_actions for each row
 when(old.action_status is distinct from new.action_status or old.progress_percent is distinct from new.progress_percent or old.progress_note is distinct from new.progress_note)
 execute function private.notify_resolution_action_progress();
revoke all on function private.notify_meeting_invitation(),private.notify_meeting_invitation_changes(),private.notify_resolution_action_assignment(),private.notify_resolution_action_progress() from public;

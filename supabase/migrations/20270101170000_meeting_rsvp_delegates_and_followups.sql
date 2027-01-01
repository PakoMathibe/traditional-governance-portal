create table if not exists makgotla.governance_meeting_rsvp_organisers (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 meeting_id uuid not null references makgotla.governance_meetings(id) on delete cascade,
 person_id uuid not null references makgotla.people(id),
 assigned_by uuid not null default auth.uid(),
 created_at timestamptz not null default now(),
 constraint governance_meeting_rsvp_organisers_meeting_person_key unique(meeting_id,person_id)
);
create index if not exists governance_meeting_rsvp_organisers_authority_meeting_idx
 on makgotla.governance_meeting_rsvp_organisers(authority_id,meeting_id);
alter table makgotla.governance_meeting_rsvp_organisers enable row level security;
create policy governance_meeting_rsvp_organisers_admin_read on makgotla.governance_meeting_rsvp_organisers
 for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_rsvp_organisers_admin_insert on makgotla.governance_meeting_rsvp_organisers
 for insert to authenticated with check(private.has_authority_admin_access(authority_id) and assigned_by=(select auth.uid())
  and exists(select 1 from makgotla.governance_meetings m where m.id=meeting_id and m.authority_id=authority_id)
  and exists(select 1 from makgotla.people p where p.id=person_id and p.authority_id=authority_id and p.person_status='active')
  and exists(select 1 from makgotla.person_account_links l where l.authority_id=authority_id and l.person_id=person_id and l.link_type='self' and l.verification_status='verified'));
create policy governance_meeting_rsvp_organisers_admin_delete on makgotla.governance_meeting_rsvp_organisers
 for delete to authenticated using(private.has_authority_admin_access(authority_id));
grant select,insert,delete on makgotla.governance_meeting_rsvp_organisers to authenticated;

create table if not exists makgotla.meeting_rsvp_followups (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 meeting_id uuid not null references makgotla.governance_meetings(id),
 invitation_id uuid not null references makgotla.meeting_invitations(id),
 follow_up_type text not null check(follow_up_type in ('manual_reminder','phone_call','email','in_person','other')),
 note text not null check(length(trim(note)) between 3 and 2000),
 recorded_by uuid not null default auth.uid(),
 created_at timestamptz not null default now()
);
create index if not exists meeting_rsvp_followups_authority_invitation_idx
 on makgotla.meeting_rsvp_followups(authority_id,invitation_id,created_at desc);
alter table makgotla.meeting_rsvp_followups enable row level security;
create policy meeting_rsvp_followups_admin_read on makgotla.meeting_rsvp_followups
 for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy meeting_rsvp_followups_admin_insert on makgotla.meeting_rsvp_followups
 for insert to authenticated with check(private.has_authority_admin_access(authority_id)
  and recorded_by=(select auth.uid())
  and exists(select 1 from makgotla.meeting_invitations i where i.id=invitation_id and i.meeting_id=meeting_id and i.authority_id=authority_id and i.response='pending')
  and exists(select 1 from makgotla.governance_meetings m where m.id=meeting_id and m.authority_id=authority_id));
grant select,insert on makgotla.meeting_rsvp_followups to authenticated;

create or replace function private.notify_meeting_rsvp_response()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 v_meeting makgotla.governance_meetings%rowtype;
 v_invitee_name text;
 v_response_label text;
begin
 if new.response not in ('accepted','declined','tentative')
    or old.response is not distinct from new.response
    or new.responded_at is null then return new; end if;
 select * into v_meeting from makgotla.governance_meetings m
 where m.id=new.meeting_id and m.authority_id=new.authority_id;
 if not found then return new; end if;
 select concat_ws(' ',nullif(p.legal_first_name,''),nullif(p.legal_surname,''))
 into v_invitee_name from makgotla.people p
 where p.id=new.person_id and p.authority_id=new.authority_id;
 v_invitee_name:=coalesce(nullif(v_invitee_name,''),'An invited person');
 v_response_label:=case new.response when 'accepted' then 'accepted' when 'declined' then 'declined' else 'responded as tentative' end;
 insert into makgotla.governance_workflow_notifications
  (authority_id,person_id,source_type,source_id,event_type,title,message)
 select distinct new.authority_id,recipient.person_id,'meeting_invitation',new.id,'rsvp_response',
  'Meeting RSVP: '||v_invitee_name,
  v_invitee_name||' '||v_response_label||' the invitation to "'||v_meeting.title||'".'
 from (
  select l.person_id from makgotla.person_account_links l
  where v_meeting.created_by is not null and l.user_id=v_meeting.created_by
   and l.authority_id=new.authority_id and l.link_type='self' and l.verification_status='verified'
  union
  select l.person_id from makgotla.governance_meeting_rsvp_organisers o
  join makgotla.person_account_links l on l.person_id=o.person_id and l.authority_id=o.authority_id
  where o.meeting_id=new.meeting_id and o.authority_id=new.authority_id
   and l.link_type='self' and l.verification_status='verified'
 ) recipient
 where recipient.person_id<>new.person_id;
 return new;
end $$;

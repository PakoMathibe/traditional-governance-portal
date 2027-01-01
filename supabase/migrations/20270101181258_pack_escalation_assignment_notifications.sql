create table makgotla.pack_escalation_assignment_notifications (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 recipient_user_id uuid not null references auth.users(id),
 case_id uuid not null references makgotla.pack_escalation_cases(id),
 event_type text not null check(event_type in ('assigned','reassigned','unassigned')),
 title text not null,
 message text not null,
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index pack_escalation_assignment_notifications_inbox_idx
 on makgotla.pack_escalation_assignment_notifications(recipient_user_id,created_at desc);
alter table makgotla.pack_escalation_assignment_notifications enable row level security;
revoke all on makgotla.pack_escalation_assignment_notifications from anon,authenticated;
grant select on makgotla.pack_escalation_assignment_notifications to authenticated;
create policy pack_case_notification_read on makgotla.pack_escalation_assignment_notifications
 for select to authenticated using(recipient_user_id=auth.uid());
create or replace function makgotla.save_pack_escalation_case(p_publication uuid,p_status text,p_assignee uuid,p_note text,p_expected timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid; c makgotla.pack_escalation_cases%rowtype; result uuid; previous_assignee uuid; case_title text;
begin
 select authority_id,meeting_title||' · Edition '||publication_number into a,case_title
 from makgotla.governance_meeting_pack_publications where id=p_publication;
 if a is null or not private.has_authority_admin_access(a) then raise exception 'Not authorised'; end if;
 if p_status not in ('open','in_progress','resolved') or p_status is null or length(trim(coalesce(p_note,'')))<1 or length(p_note)>4000 then raise exception 'Invalid case details'; end if;
 if p_assignee is not null and not exists(select 1 from makgotla.authority_memberships m where m.authority_id=a and m.user_id=p_assignee and m.membership_status='active' and m.role_code in ('authority_admin','governance_official') and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())) then raise exception 'Invalid assignee'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_publication::text,0));
 select * into c from makgotla.pack_escalation_cases where publication_id=p_publication for update;
 if found then
   if p_expected is distinct from c.updated_at then raise exception 'Case changed; refresh and retry'; end if;
   if c.status='resolved' and p_status<>'resolved' then raise exception 'Resolved cases cannot be reopened'; end if;
   previous_assignee:=c.assigned_user_id;
   update makgotla.pack_escalation_cases set status=p_status,assigned_user_id=p_assignee,resolution=case when p_status='resolved' then trim(p_note) else null end,updated_at=clock_timestamp() where id=c.id returning id into result;
 else
   if p_expected is not null or p_status<>'open' then raise exception 'New case must be open'; end if;
   insert into makgotla.pack_escalation_cases(authority_id,publication_id,assigned_user_id,created_by) values(a,p_publication,p_assignee,auth.uid()) returning id into result;
 end if;
 insert into makgotla.pack_escalation_case_events(case_id,authority_id,actor_id,status,assigned_user_id,note) values(result,a,auth.uid(),p_status,p_assignee,trim(p_note));
 if p_assignee is distinct from previous_assignee then
   if p_assignee is not null then
     insert into makgotla.pack_escalation_assignment_notifications(authority_id,recipient_user_id,case_id,event_type,title,message)
     values(a,p_assignee,result,case when previous_assignee is null then 'assigned' else 'reassigned' end,
       case when previous_assignee is null then 'Escalation case assigned' else 'Escalation case reassigned to you' end,
       'You have been assigned: '||case_title||'. Open your escalation case inbox to review it.');
   end if;
   if previous_assignee is not null then
     insert into makgotla.pack_escalation_assignment_notifications(authority_id,recipient_user_id,case_id,event_type,title,message)
     values(a,previous_assignee,result,'unassigned','Escalation case assignment changed',
       'Your assignment has changed: '||case_title||'. Check your escalation case inbox for details.');
   end if;
 end if;
 return result;
end $$;
revoke all on function makgotla.save_pack_escalation_case(uuid,text,uuid,text,timestamptz) from public,anon;
grant execute on function makgotla.save_pack_escalation_case(uuid,text,uuid,text,timestamptz) to authenticated;
create function makgotla.my_pack_escalation_case_notifications()
returns table(id uuid,authority_id uuid,case_id uuid,event_type text,title text,message text,created_at timestamptz,read_at timestamptz)
language sql stable security definer set search_path='' as $$
 select n.id,n.authority_id,n.case_id,n.event_type,n.title,n.message,n.created_at,n.read_at
 from makgotla.pack_escalation_assignment_notifications n
 where n.recipient_user_id=auth.uid()
 and exists(select 1 from makgotla.authority_memberships m where m.user_id=auth.uid() and m.authority_id=n.authority_id and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 order by n.created_at desc,n.id desc limit 100
$$;
create function makgotla.mark_pack_escalation_case_notification_read(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update makgotla.pack_escalation_assignment_notifications n set read_at=coalesce(n.read_at,now())
 where n.id=p_id and n.recipient_user_id=auth.uid()
 and exists(select 1 from makgotla.authority_memberships m where m.user_id=auth.uid() and m.authority_id=n.authority_id and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()));
 return found;
end $$;
revoke all on function makgotla.my_pack_escalation_case_notifications() from public,anon;
revoke all on function makgotla.mark_pack_escalation_case_notification_read(uuid) from public,anon;
grant execute on function makgotla.my_pack_escalation_case_notifications() to authenticated;
grant execute on function makgotla.mark_pack_escalation_case_notification_read(uuid) to authenticated;
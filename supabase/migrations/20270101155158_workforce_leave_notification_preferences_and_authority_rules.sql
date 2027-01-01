create table makgotla.workforce_leave_notification_rules (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 event_type text not null check (event_type in ('request_submitted','supervisor_action_required','request_approved','request_rejected','request_cancelled','supervisor_reminder')),
 is_enabled boolean not null default true,
 title_template text,
 message_template text,
 updated_at timestamptz not null default now(),
 updated_by uuid,
 unique(authority_id,event_type),
 check (title_template is null or char_length(trim(title_template)) between 2 and 160),
 check (message_template is null or char_length(trim(message_template)) between 2 and 1200)
);
create index workforce_leave_notification_rules_authority_idx on makgotla.workforce_leave_notification_rules(authority_id);
alter table makgotla.workforce_leave_notification_rules enable row level security;
create policy workforce_leave_notification_rules_admin_select on makgotla.workforce_leave_notification_rules for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy workforce_leave_notification_rules_admin_insert on makgotla.workforce_leave_notification_rules for insert to authenticated with check (private.has_authority_admin_access(authority_id) and (updated_by is null or updated_by=(select auth.uid())));
create policy workforce_leave_notification_rules_admin_update on makgotla.workforce_leave_notification_rules for update to authenticated using (private.has_authority_admin_access(authority_id)) with check (private.has_authority_admin_access(authority_id) and (updated_by is null or updated_by=(select auth.uid())));
grant select,insert,update on makgotla.workforce_leave_notification_rules to authenticated;

create table makgotla.workforce_leave_notification_preferences (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 person_id uuid not null references makgotla.people(id) on delete cascade,
 event_type text not null check (event_type in ('request_submitted','supervisor_action_required','request_approved','request_rejected','request_cancelled','supervisor_reminder')),
 enabled boolean not null default true,
 updated_at timestamptz not null default now(),
 unique(authority_id,person_id,event_type)
);
create index workforce_leave_notification_preferences_person_idx on makgotla.workforce_leave_notification_preferences(authority_id,person_id);
alter table makgotla.workforce_leave_notification_preferences enable row level security;
create policy workforce_leave_notification_preferences_self_select on makgotla.workforce_leave_notification_preferences for select to authenticated using (makgotla.is_notification_recipient(authority_id,person_id));
create policy workforce_leave_notification_preferences_self_insert on makgotla.workforce_leave_notification_preferences for insert to authenticated with check (makgotla.is_notification_recipient(authority_id,person_id));
create policy workforce_leave_notification_preferences_self_update on makgotla.workforce_leave_notification_preferences for update to authenticated using (makgotla.is_notification_recipient(authority_id,person_id)) with check (makgotla.is_notification_recipient(authority_id,person_id));
grant select,insert,update on makgotla.workforce_leave_notification_preferences to authenticated;

create or replace function private.notify_workforce_leave_request()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
 v_employee_person uuid; v_supervisor_person uuid; v_employee_name text; v_leave_name text;
 v_event text; v_title text; v_message text; v_enabled boolean;
 v_title_template text; v_message_template text;
begin
 select e.person_id,e.reports_to_person_id,trim(p.legal_first_name||' '||p.legal_surname),t.leave_name
 into v_employee_person,v_supervisor_person,v_employee_name,v_leave_name
 from makgotla.workforce_employment_records e
 join makgotla.people p on p.id=e.person_id and p.authority_id=e.authority_id
 join makgotla.workforce_leave_types t on t.id=new.leave_type_id and t.authority_id=e.authority_id
 where e.id=new.employment_record_id and e.authority_id=new.authority_id;
 if v_employee_person is null then return new; end if;
 if tg_op='INSERT' then
  v_event:='request_submitted';
  select is_enabled,title_template,message_template into v_enabled,v_title_template,v_message_template
   from makgotla.workforce_leave_notification_rules where authority_id=new.authority_id and event_type=v_event;
  if coalesce(v_enabled,true) and coalesce((select enabled from makgotla.workforce_leave_notification_preferences where authority_id=new.authority_id and person_id=v_employee_person and event_type=v_event),true) then
   v_title:=coalesce(v_title_template,'Leave request submitted');
   v_message:=coalesce(v_message_template,'Your {leave_name} request for {start_date} to {end_date} has been submitted and is awaiting a decision.');
   v_message:=replace(replace(replace(replace(v_message,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name),'{start_date}',new.start_date::text),'{end_date}',new.end_date::text);
   v_title:=replace(replace(v_title,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name);
   insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
   values(new.authority_id,new.employment_record_id,new.id,v_employee_person,v_event,v_title,v_message);
  end if;
  if v_supervisor_person is not null and v_supervisor_person<>v_employee_person then
   v_event:='supervisor_action_required';
   select is_enabled,title_template,message_template into v_enabled,v_title_template,v_message_template from makgotla.workforce_leave_notification_rules where authority_id=new.authority_id and event_type=v_event;
   if coalesce(v_enabled,true) and coalesce((select enabled from makgotla.workforce_leave_notification_preferences where authority_id=new.authority_id and person_id=v_supervisor_person and event_type=v_event),true) then
    v_title:=coalesce(v_title_template,'Leave request needs your review');
    v_message:=coalesce(v_message_template,'{employee_name} has submitted a {leave_name} request for {start_date} to {end_date}. Please review it in Workforce approvals.');
    v_message:=replace(replace(replace(replace(v_message,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name),'{start_date}',new.start_date::text),'{end_date}',new.end_date::text);
    v_title:=replace(replace(v_title,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name);
    insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
    values(new.authority_id,new.employment_record_id,new.id,v_supervisor_person,v_event,v_title,v_message);
   end if;
  end if;
 elsif old.request_status is distinct from new.request_status and new.request_status in ('approved','rejected','cancelled') then
  v_event:=case new.request_status when 'approved' then 'request_approved' when 'rejected' then 'request_rejected' else 'request_cancelled' end;
  select is_enabled,title_template,message_template into v_enabled,v_title_template,v_message_template from makgotla.workforce_leave_notification_rules where authority_id=new.authority_id and event_type=v_event;
  if coalesce(v_enabled,true) and coalesce((select enabled from makgotla.workforce_leave_notification_preferences where authority_id=new.authority_id and person_id=v_employee_person and event_type=v_event),true) then
   v_title:=coalesce(v_title_template,case new.request_status when 'approved' then 'Leave request approved' when 'rejected' then 'Leave request not approved' else 'Leave request cancelled' end);
   v_message:=coalesce(v_message_template,case new.request_status when 'approved' then 'Your {leave_name} request for {start_date} to {end_date} has been approved.' when 'rejected' then 'Your {leave_name} request for {start_date} to {end_date} was not approved. Please review the decision with your supervisor or authority.' else 'Your {leave_name} request for {start_date} to {end_date} has been cancelled.' end);
   v_message:=replace(replace(replace(replace(v_message,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name),'{start_date}',new.start_date::text),'{end_date}',new.end_date::text);
   v_title:=replace(replace(v_title,'{employee_name}',v_employee_name),'{leave_name}',v_leave_name);
   insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
   values(new.authority_id,new.employment_record_id,new.id,v_employee_person,v_event,v_title,v_message);
  end if;
  if new.request_status='cancelled' and v_supervisor_person is not null and v_supervisor_person<>v_employee_person
   and coalesce((select is_enabled from makgotla.workforce_leave_notification_rules where authority_id=new.authority_id and event_type='request_cancelled'),true)
   and coalesce((select enabled from makgotla.workforce_leave_notification_preferences where authority_id=new.authority_id and person_id=v_supervisor_person and event_type='request_cancelled'),true) then
   insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
   values(new.authority_id,new.employment_record_id,new.id,v_supervisor_person,'request_cancelled','Leave request cancelled',v_employee_name||' has cancelled the '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||'.');
  end if;
 end if;
 return new;
end;
$$;
revoke all on function private.notify_workforce_leave_request() from public,anon,authenticated;

create or replace function private.dispatch_workforce_leave_reminders()
returns integer language plpgsql security definer set search_path=''
as $$
declare v_count integer:=0; r record; v_title text; v_message text;
begin
 for r in
  select q.id,q.authority_id,q.employment_record_id,q.start_date,q.end_date,e.reports_to_person_id,
   e.person_id as employee_person_id,trim(p.legal_first_name||' '||p.legal_surname) as employee_name,t.leave_name
  from makgotla.workforce_leave_requests q
  join makgotla.workforce_employment_records e on e.id=q.employment_record_id and e.authority_id=q.authority_id
  join makgotla.people p on p.id=e.person_id and p.authority_id=e.authority_id
  join makgotla.workforce_leave_types t on t.id=q.leave_type_id and t.authority_id=q.authority_id
  where q.request_status='pending' and q.submitted_at<=now()-interval '2 days'
   and e.reports_to_person_id is not null and e.reports_to_person_id<>e.person_id
   and exists(select 1 from makgotla.person_account_links l where l.authority_id=q.authority_id and l.person_id=e.reports_to_person_id and l.link_type='self' and l.verification_status='verified')
   and coalesce((select is_enabled from makgotla.workforce_leave_notification_rules nr where nr.authority_id=q.authority_id and nr.event_type='supervisor_reminder'),true)
   and coalesce((select enabled from makgotla.workforce_leave_notification_preferences np where np.authority_id=q.authority_id and np.person_id=e.reports_to_person_id and np.event_type='supervisor_reminder'),true)
   and not exists(select 1 from makgotla.workforce_leave_notifications n where n.leave_request_id=q.id and n.recipient_person_id=e.reports_to_person_id and n.event_type='supervisor_reminder' and n.created_at>now()-interval '3 days')
 loop
  select coalesce(title_template,'Leave request awaiting your decision'),coalesce(message_template,'{employee_name}''s {leave_name} request for {start_date} to {end_date} is still awaiting a decision. Please review it in Workforce approvals.')
   into v_title,v_message from makgotla.workforce_leave_notification_rules where authority_id=r.authority_id and event_type='supervisor_reminder';
  v_title:=coalesce(v_title,'Leave request awaiting your decision');
  v_message:=coalesce(v_message,'{employee_name}''s '||r.leave_name||' request for '||r.start_date::text||' to '||r.end_date::text||' is still awaiting a decision. Please review it in Workforce approvals.');
  v_title:=replace(replace(v_title,'{employee_name}',r.employee_name),'{leave_name}',r.leave_name);
  v_message:=replace(replace(replace(replace(v_message,'{employee_name}',r.employee_name),'{leave_name}',r.leave_name),'{start_date}',r.start_date::text),'{end_date}',r.end_date::text);
  insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
  values(r.authority_id,r.employment_record_id,r.id,r.reports_to_person_id,'supervisor_reminder',v_title,v_message);
  v_count:=v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function private.dispatch_workforce_leave_reminders() from public,anon,authenticated;

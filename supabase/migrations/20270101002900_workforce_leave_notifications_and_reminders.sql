create table makgotla.workforce_leave_notifications (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 employment_record_id uuid not null references makgotla.workforce_employment_records(id),
 leave_request_id uuid not null references makgotla.workforce_leave_requests(id),
 recipient_person_id uuid not null references makgotla.people(id),
 event_type text not null check (event_type in ('request_submitted','supervisor_action_required','request_approved','request_rejected','request_cancelled','supervisor_reminder')),
 title text not null check (char_length(trim(title)) between 2 and 160),
 message text not null check (char_length(trim(message)) between 2 and 1200),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index workforce_leave_notifications_recipient_idx
 on makgotla.workforce_leave_notifications(authority_id,recipient_person_id,created_at desc);
create index workforce_leave_notifications_request_idx
 on makgotla.workforce_leave_notifications(leave_request_id,event_type,created_at desc);
alter table makgotla.workforce_leave_notifications enable row level security;
create policy workforce_leave_notifications_recipient_select
 on makgotla.workforce_leave_notifications for select to authenticated
 using (makgotla.is_notification_recipient(authority_id,recipient_person_id));
create policy workforce_leave_notifications_recipient_update
 on makgotla.workforce_leave_notifications for update to authenticated
 using (makgotla.is_notification_recipient(authority_id,recipient_person_id))
 with check (makgotla.is_notification_recipient(authority_id,recipient_person_id));
grant select on makgotla.workforce_leave_notifications to authenticated;
grant update(read_at) on makgotla.workforce_leave_notifications to authenticated;

create or replace function private.notify_workforce_leave_request()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_employee_person uuid; v_supervisor_person uuid; v_employee_name text; v_leave_name text;
 v_event text; v_title text; v_message text;
begin
 select e.person_id,e.reports_to_person_id,trim(p.legal_first_name||' '||p.legal_surname),t.leave_name
 into v_employee_person,v_supervisor_person,v_employee_name,v_leave_name
 from makgotla.workforce_employment_records e
 join makgotla.people p on p.id=e.person_id and p.authority_id=e.authority_id
 join makgotla.workforce_leave_types t on t.id=new.leave_type_id and t.authority_id=e.authority_id
 where e.id=new.employment_record_id and e.authority_id=new.authority_id;
 if v_employee_person is null then return new; end if;
 if tg_op='INSERT' then
  insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
  values(new.authority_id,new.employment_record_id,new.id,v_employee_person,'request_submitted','Leave request submitted',
   'Your '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||' has been submitted and is awaiting a decision.');
  if v_supervisor_person is not null and v_supervisor_person<>v_employee_person then
   insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
   values(new.authority_id,new.employment_record_id,new.id,v_supervisor_person,'supervisor_action_required','Leave request needs your review',
    v_employee_name||' has submitted a '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||'. Please review it in Workforce approvals.');
  end if;
 elsif old.request_status is distinct from new.request_status and new.request_status in ('approved','rejected','cancelled') then
  v_event:=case new.request_status when 'approved' then 'request_approved' when 'rejected' then 'request_rejected' else 'request_cancelled' end;
  v_title:=case new.request_status when 'approved' then 'Leave request approved' when 'rejected' then 'Leave request not approved' else 'Leave request cancelled' end;
  v_message:=case new.request_status
   when 'approved' then 'Your '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||' has been approved.'
   when 'rejected' then 'Your '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||' was not approved. Please review the decision with your supervisor or authority.'
   else 'Your '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||' has been cancelled.' end;
  insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
  values(new.authority_id,new.employment_record_id,new.id,v_employee_person,v_event,v_title,v_message);
  if new.request_status='cancelled' and v_supervisor_person is not null and v_supervisor_person<>v_employee_person then
   insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
   values(new.authority_id,new.employment_record_id,new.id,v_supervisor_person,'request_cancelled','Leave request cancelled',
    v_employee_name||' has cancelled the '||v_leave_name||' request for '||new.start_date::text||' to '||new.end_date::text||'.');
  end if;
 end if;
 return new;
end;
$$;
revoke all on function private.notify_workforce_leave_request() from public,anon,authenticated;
create trigger workforce_leave_request_notifications
 after insert or update of request_status on makgotla.workforce_leave_requests
 for each row execute function private.notify_workforce_leave_request();

create or replace function private.dispatch_workforce_leave_reminders()
returns integer language plpgsql security definer set search_path=''
as $$
declare v_count integer:=0; r record;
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
   and exists(select 1 from makgotla.person_account_links l where l.authority_id=q.authority_id
    and l.person_id=e.reports_to_person_id and l.link_type='self' and l.verification_status='verified')
   and not exists(select 1 from makgotla.workforce_leave_notifications n where n.leave_request_id=q.id
    and n.recipient_person_id=e.reports_to_person_id and n.event_type='supervisor_reminder'
    and n.created_at>now()-interval '3 days')
 loop
  insert into makgotla.workforce_leave_notifications(authority_id,employment_record_id,leave_request_id,recipient_person_id,event_type,title,message)
  values(r.authority_id,r.employment_record_id,r.id,r.reports_to_person_id,'supervisor_reminder','Leave request awaiting your decision',
   r.employee_name||'''s '||r.leave_name||' request for '||r.start_date::text||' to '||r.end_date::text||' is still awaiting a decision. Please review it in Workforce approvals.');
  v_count:=v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function private.dispatch_workforce_leave_reminders() from public,anon,authenticated;
do $$
begin
 if not exists(select 1 from cron.job where jobname='makgotla-workforce-leave-reminders') then
  perform cron.schedule('makgotla-workforce-leave-reminders','15 5 * * *','select private.dispatch_workforce_leave_reminders();');
 end if;
end;
$$;

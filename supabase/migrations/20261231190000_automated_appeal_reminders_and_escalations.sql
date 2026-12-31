create table if not exists private.appeal_reminder_dispatches (
  id uuid primary key default gen_random_uuid(),
  authority_id uuid not null references makgotla.traditional_authorities(id),
  appeal_id uuid not null references makgotla.succession_decision_appeals(id),
  recipient_person_id uuid not null references makgotla.people(id),
  event_key text not null,
  created_at timestamptz not null default now(),
  unique (authority_id, appeal_id, recipient_person_id, event_key)
);
revoke all on private.appeal_reminder_dispatches from public, anon, authenticated;
alter table makgotla.succession_notifications drop constraint if exists succession_notifications_event_type_check;
alter table makgotla.succession_notifications add constraint succession_notifications_event_type_check
check (event_type = any (array['hearing_invitation','hearing_outcome','issue_resolution','appeal_reminder','appeal_escalation']));
create or replace function private.dispatch_appeal_reminders()
returns integer language plpgsql security definer set search_path = ''
as $function$
declare v_count integer := 0; r record; recipient record; v_event_key text; v_message text; v_event_type text;
begin
  for r in select p.authority_id,p.appeal_id,p.person_id,p.published_at
    from makgotla.appeal_decision_publications p
    where p.acknowledged_at is null and p.published_at <= now()-interval '7 days'
      and exists (select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id
        and l.person_id=p.person_id and l.link_type='self' and l.verification_status='verified')
  loop
    v_event_key := 'decision_unack_week_'||floor(extract(epoch from (now()-r.published_at))/604800)::bigint::text;
    insert into private.appeal_reminder_dispatches(authority_id,appeal_id,recipient_person_id,event_key)
      values(r.authority_id,r.appeal_id,r.person_id,v_event_key) on conflict do nothing;
    if found then
      insert into makgotla.succession_notifications(authority_id,person_id,event_type,message)
      values(r.authority_id,r.person_id,'appeal_reminder','A published appeal outcome is awaiting your acknowledgement of receipt. Please review it in your succession notifications. Acknowledgement confirms receipt only.');
      v_count:=v_count+1;
    end if;
  end loop;
  for r in select i.authority_id,i.appeal_id,i.due_at from makgotla.appeal_implementation_records i
    where i.due_at is not null and i.status<>'recorded'
      and (i.due_at::date in (current_date+7,current_date+3,current_date+1) or i.due_at::date in (current_date-1,current_date-7))
  loop
    v_event_key:=case when r.due_at::date=current_date+7 then 'implementation_due_7d'
      when r.due_at::date=current_date+3 then 'implementation_due_3d'
      when r.due_at::date=current_date+1 then 'implementation_due_1d'
      when r.due_at::date=current_date-1 then 'implementation_overdue_1d' else 'implementation_overdue_7d' end;
    v_message:=case when r.due_at::date>current_date
      then 'Appeal implementation deadline approaching ('||v_event_key||'). Review the implementation register and confirm progress.'
      else 'Appeal implementation is overdue ('||v_event_key||'). Review the implementation register and record the next administrative action.' end;
    v_event_type:=case when r.due_at::date>current_date then 'appeal_reminder' else 'appeal_escalation' end;
    for recipient in select distinct l.person_id from makgotla.authority_memberships m
      join makgotla.person_account_links l on l.authority_id=m.authority_id and l.user_id=m.user_id
        and l.link_type='self' and l.verification_status='verified'
      where m.authority_id=r.authority_id and m.role_code='authority_admin' and m.membership_status='active'
        and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
    loop
      insert into private.appeal_reminder_dispatches(authority_id,appeal_id,recipient_person_id,event_key)
        values(r.authority_id,r.appeal_id,recipient.person_id,v_event_key) on conflict do nothing;
      if found then
        insert into makgotla.succession_notifications(authority_id,person_id,event_type,message)
        values(r.authority_id,recipient.person_id,v_event_type,v_message||' Appeal reference: '||r.appeal_id::text||'.');
        v_count:=v_count+1;
      end if;
    end loop;
  end loop;
  for r in select e.authority_id,e.appeal_id,e.proposed_at,e.proposed_by
    from makgotla.appeal_execution_authorisations e
    where e.approved_at is null and e.proposed_at<=now()-interval '3 days'
  loop
    v_event_key:='execution_pending_week_'||floor(extract(epoch from (now()-r.proposed_at))/604800)::bigint::text;
    for recipient in select distinct l.person_id,l.user_id from makgotla.authority_memberships m
      join makgotla.person_account_links l on l.authority_id=m.authority_id and l.user_id=m.user_id
        and l.link_type='self' and l.verification_status='verified'
      where m.authority_id=r.authority_id and m.role_code='authority_admin' and m.membership_status='active'
        and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
        and l.user_id<>r.proposed_by
    loop
      insert into private.appeal_reminder_dispatches(authority_id,appeal_id,recipient_person_id,event_key)
        values(r.authority_id,r.appeal_id,recipient.person_id,v_event_key) on conflict do nothing;
      if found then
        insert into makgotla.succession_notifications(authority_id,person_id,event_type,message)
        values(r.authority_id,recipient.person_id,'appeal_escalation','An appeal execution proposal is awaiting independent approval. Review the execution authorisation register. Appeal reference: '||r.appeal_id::text||'.');
        v_count:=v_count+1;
      end if;
    end loop;
  end loop;
  return v_count;
end;
$function$;
revoke all on function private.dispatch_appeal_reminders() from public,anon,authenticated;
do $schedule$ declare v_job_id bigint; begin
  select jobid into v_job_id from cron.job where jobname='makgotla-appeal-reminders';
  if v_job_id is not null then perform cron.unschedule(v_job_id); end if;
  perform cron.schedule('makgotla-appeal-reminders','0 5 * * *','select private.dispatch_appeal_reminders();');
end; $schedule$;

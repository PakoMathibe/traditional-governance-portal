create table if not exists makgotla.official_notification_preferences (
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 category text not null check (category in ('case_assignment')),
 in_app_enabled boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(authority_id,user_id,category)
);
alter table makgotla.official_notification_preferences enable row level security;
revoke all on makgotla.official_notification_preferences from anon,public;
grant select,insert,update on makgotla.official_notification_preferences to authenticated;
drop policy if exists official_notification_preferences_read_self on makgotla.official_notification_preferences;
create policy official_notification_preferences_read_self on makgotla.official_notification_preferences
 for select to authenticated using (user_id=(select auth.uid()) and exists(
  select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
  and m.authority_id=official_notification_preferences.authority_id and m.membership_status='active'
  and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())));
drop policy if exists official_notification_preferences_insert_self on makgotla.official_notification_preferences;
create policy official_notification_preferences_insert_self on makgotla.official_notification_preferences
 for insert to authenticated with check (user_id=(select auth.uid()) and exists(
  select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
  and m.authority_id=official_notification_preferences.authority_id and m.membership_status='active'
  and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())));
drop policy if exists official_notification_preferences_update_self on makgotla.official_notification_preferences;
create policy official_notification_preferences_update_self on makgotla.official_notification_preferences
 for update to authenticated using (user_id=(select auth.uid()) and exists(
  select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
  and m.authority_id=official_notification_preferences.authority_id and m.membership_status='active'
  and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())))
 with check (user_id=(select auth.uid()) and exists(
  select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
  and m.authority_id=official_notification_preferences.authority_id and m.membership_status='active'
  and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())));
create index if not exists official_notification_preferences_user_idx on makgotla.official_notification_preferences(user_id,authority_id);
create or replace function makgotla.my_official_notification_centre()
returns table(source_key text,notification_id uuid,authority_id uuid,event_type text,title text,message text,created_at timestamptz,read_at timestamptz)
language sql stable security definer set search_path='' as $$
 select q.source_key,q.notification_id,q.authority_id,q.event_type,q.title,q.message,q.created_at,q.read_at
 from (
  select 'case_assignment'::text as source_key,n.id as notification_id,n.authority_id,n.event_type,n.title,n.message,n.created_at,n.read_at
  from makgotla.pack_escalation_assignment_notifications n
  where n.recipient_user_id=auth.uid()
   and exists(select 1 from makgotla.authority_memberships m where m.user_id=auth.uid() and m.authority_id=n.authority_id
    and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
   and coalesce((select p.in_app_enabled from makgotla.official_notification_preferences p
    where p.authority_id=n.authority_id and p.user_id=auth.uid() and p.category='case_assignment'),true)
  union all
  select 'governance_workflow'::text,n.id,n.authority_id,n.event_type,n.title,n.message,n.created_at,n.read_at
  from makgotla.governance_workflow_notifications n
  where exists(select 1 from makgotla.person_account_links l join makgotla.authority_memberships m
   on m.authority_id=l.authority_id and m.user_id=l.user_id
   where l.user_id=auth.uid() and l.authority_id=n.authority_id and l.person_id=n.person_id
    and l.link_type='self' and l.verification_status='verified' and m.membership_status='active'
    and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 ) q order by q.created_at desc,q.notification_id desc limit 200
$$;
create or replace function makgotla.my_official_notification_unread_count()
returns bigint language sql stable security definer set search_path='' as $$
 select
  (select count(*) from makgotla.pack_escalation_assignment_notifications n
   where n.recipient_user_id=auth.uid() and n.read_at is null
    and exists(select 1 from makgotla.authority_memberships m where m.user_id=auth.uid() and m.authority_id=n.authority_id
     and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
    and coalesce((select p.in_app_enabled from makgotla.official_notification_preferences p
     where p.authority_id=n.authority_id and p.user_id=auth.uid() and p.category='case_assignment'),true))
  +(select count(*) from makgotla.governance_workflow_notifications n where n.read_at is null
   and exists(select 1 from makgotla.person_account_links l join makgotla.authority_memberships m
    on m.authority_id=l.authority_id and m.user_id=l.user_id
    where l.user_id=auth.uid() and l.authority_id=n.authority_id and l.person_id=n.person_id
     and l.link_type='self' and l.verification_status='verified' and m.membership_status='active'
     and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())))
$$;
create or replace function makgotla.mark_all_official_notifications_read()
returns integer language plpgsql security definer set search_path='' as $$
declare changed integer:=0; affected integer:=0;
begin
 if auth.uid() is null then return 0; end if;
 update makgotla.pack_escalation_assignment_notifications n set read_at=now()
 where n.recipient_user_id=auth.uid() and n.read_at is null
 and exists(select 1 from makgotla.authority_memberships m where m.user_id=auth.uid() and m.authority_id=n.authority_id
  and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 and coalesce((select p.in_app_enabled from makgotla.official_notification_preferences p
  where p.authority_id=n.authority_id and p.user_id=auth.uid() and p.category='case_assignment'),true);
 get diagnostics affected=row_count; changed:=changed+affected;
 update makgotla.governance_workflow_notifications n set read_at=now()
 where n.read_at is null and exists(select 1 from makgotla.person_account_links l join makgotla.authority_memberships m
  on m.authority_id=l.authority_id and m.user_id=l.user_id
  where l.user_id=auth.uid() and l.authority_id=n.authority_id and l.person_id=n.person_id
   and l.link_type='self' and l.verification_status='verified' and m.membership_status='active'
   and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()));
 get diagnostics affected=row_count; changed:=changed+affected;
 return changed;
end
$$;

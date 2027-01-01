create table if not exists makgotla.official_notification_channel_consents (
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 channel text not null check (channel in ('email','sms')),
 category text not null check (category in ('case_assignment')),
 is_granted boolean not null default false,
 terms_version text not null,
 granted_at timestamptz,
 revoked_at timestamptz,
 identity_updated_at timestamptz,
 updated_at timestamptz not null default now(),
 primary key(authority_id,user_id,channel,category),
 check ((is_granted and granted_at is not null and revoked_at is null and identity_updated_at is not null)
  or (not is_granted and revoked_at is not null))
);
create table if not exists makgotla.official_notification_channel_consent_events (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 channel text not null check (channel in ('email','sms')),
 category text not null check (category in ('case_assignment')),
 event_type text not null check (event_type in ('granted','withdrawn')),
 terms_version text not null,
 identity_updated_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists official_notification_channel_consents_user_idx on makgotla.official_notification_channel_consents(user_id,authority_id);
create index if not exists official_notification_consent_events_history_idx on makgotla.official_notification_channel_consent_events(authority_id,user_id,channel,category,created_at desc);
alter table makgotla.official_notification_channel_consents enable row level security;
alter table makgotla.official_notification_channel_consent_events enable row level security;
revoke all on makgotla.official_notification_channel_consents from public,anon;
revoke all on makgotla.official_notification_channel_consent_events from public,anon;
grant select on makgotla.official_notification_channel_consents to authenticated;
grant select on makgotla.official_notification_channel_consent_events to authenticated;
create policy official_notification_channel_consents_read_self on makgotla.official_notification_channel_consents for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
 and m.authority_id=official_notification_channel_consents.authority_id and m.membership_status='active'
 and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())));
create policy official_notification_channel_consent_events_read_self on makgotla.official_notification_channel_consent_events for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from makgotla.authority_memberships m where m.user_id=(select auth.uid())
 and m.authority_id=official_notification_channel_consent_events.authority_id and m.membership_status='active'
 and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())));

create or replace function makgotla.set_official_notification_channel_consent(p_authority_id uuid,p_channel text,p_granted boolean,p_terms_version text)
returns void language plpgsql security definer set search_path='' as $$
declare v_user_id uuid:=auth.uid(); v_identity_updated_at timestamptz; v_verified_at timestamptz;
begin
 if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_channel not in ('email','sms') then raise exception 'Unsupported notification channel' using errcode='22023'; end if;
 if p_terms_version <> '2027-01-v1' then raise exception 'Unsupported consent terms version' using errcode='22023'; end if;
 if not exists(select 1 from makgotla.authority_memberships m where m.user_id=v_user_id and m.authority_id=p_authority_id
  and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
  and m.role_code in ('authority_admin','governance_official')) then
  raise exception 'An active official appointment is required' using errcode='42501';
 end if;
 if p_granted then
  select u.updated_at,case when p_channel='email' then u.email_confirmed_at else u.phone_confirmed_at end
   into v_identity_updated_at,v_verified_at from auth.users u where u.id=v_user_id;
  if v_verified_at is null then raise exception 'A verified destination is required before consent can be granted' using errcode='22023'; end if;
  if p_channel='email' and not exists(select 1 from auth.users u where u.id=v_user_id and nullif(btrim(u.email),'') is not null) then
   raise exception 'A verified email address is required' using errcode='22023'; end if;
  if p_channel='sms' and not exists(select 1 from auth.users u where u.id=v_user_id and nullif(btrim(u.phone),'') is not null) then
   raise exception 'A verified mobile number is required' using errcode='22023'; end if;
  insert into makgotla.official_notification_channel_consents(authority_id,user_id,channel,category,is_granted,terms_version,granted_at,revoked_at,identity_updated_at,updated_at)
  values(p_authority_id,v_user_id,p_channel,'case_assignment',true,p_terms_version,now(),null,v_identity_updated_at,now())
  on conflict(authority_id,user_id,channel,category) do update set is_granted=true,terms_version=excluded.terms_version,
   granted_at=excluded.granted_at,revoked_at=null,identity_updated_at=excluded.identity_updated_at,updated_at=now();
  insert into makgotla.official_notification_channel_consent_events(authority_id,user_id,channel,category,event_type,terms_version,identity_updated_at)
  values(p_authority_id,v_user_id,p_channel,'case_assignment','granted',p_terms_version,v_identity_updated_at);
 else
  insert into makgotla.official_notification_channel_consents(authority_id,user_id,channel,category,is_granted,terms_version,granted_at,revoked_at,identity_updated_at,updated_at)
  values(p_authority_id,v_user_id,p_channel,'case_assignment',false,p_terms_version,null,now(),null,now())
  on conflict(authority_id,user_id,channel,category) do update set is_granted=false,terms_version=excluded.terms_version,
   revoked_at=now(),identity_updated_at=null,updated_at=now();
  insert into makgotla.official_notification_channel_consent_events(authority_id,user_id,channel,category,event_type,terms_version,identity_updated_at)
  values(p_authority_id,v_user_id,p_channel,'case_assignment','withdrawn',p_terms_version,null);
 end if;
end; $$;
revoke all on function makgotla.set_official_notification_channel_consent(uuid,text,boolean,text) from public,anon;
grant execute on function makgotla.set_official_notification_channel_consent(uuid,text,boolean,text) to authenticated;

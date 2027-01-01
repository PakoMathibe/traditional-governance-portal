create or replace function makgotla.enqueue_official_notification_deliveries(p_notification_id uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare v_created integer := 0;
begin
 if not exists(select 1 from makgotla.pack_escalation_assignment_notifications n where n.id=p_notification_id) then
  raise exception 'Source notification not found' using errcode='P0002';
 end if;
 insert into makgotla.official_notification_delivery_outbox
  (authority_id,recipient_user_id,source_key,source_notification_id,channel,status,idempotency_key)
 select n.authority_id,n.recipient_user_id,'case_assignment',n.id,c.channel,'pending',
  'case-assignment:'||n.id::text||':'||c.channel
 from makgotla.pack_escalation_assignment_notifications n
 join auth.users u on u.id=n.recipient_user_id
 join makgotla.authority_memberships m on m.authority_id=n.authority_id and m.user_id=n.recipient_user_id
  and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
 join makgotla.official_notification_channel_consents c on c.authority_id=n.authority_id
  and c.user_id=n.recipient_user_id and c.category='case_assignment' and c.is_granted=true and c.revoked_at is null
  and c.identity_updated_at=u.updated_at
 where n.id=p_notification_id
  and ((c.channel='email' and u.email_confirmed_at is not null and nullif(btrim(u.email),'') is not null)
    or (c.channel='sms' and u.phone_confirmed_at is not null and nullif(btrim(u.phone),'') is not null))
 on conflict do nothing;
 get diagnostics v_created = row_count;
 return v_created;
end; $$;

create or replace function makgotla.claim_official_notification_deliveries(p_batch_size integer default 20)
returns table(outbox_id uuid,authority_id uuid,recipient_user_id uuid,channel text,destination text,lease_token uuid,attempt_number integer)
language plpgsql security definer set search_path='' as $$
begin
 if p_batch_size is null or p_batch_size<1 or p_batch_size>50 then
  raise exception 'Batch size must be between 1 and 50' using errcode='22023';
 end if;

 update makgotla.official_notification_delivery_outbox o
 set status='cancelled',lease_token=null,locked_at=null,
  last_error_code='suppressed_consent_identity_or_appointment',updated_at=now()
 where o.status in ('pending','processing')
  and (o.status='pending' or o.locked_at<now()-interval '15 minutes')
  and not exists (
   select 1 from auth.users u
   join makgotla.official_notification_channel_consents c on c.user_id=u.id
    and c.authority_id=o.authority_id and c.channel=o.channel and c.category='case_assignment'
    and c.is_granted=true and c.revoked_at is null and c.identity_updated_at=u.updated_at
   join makgotla.authority_memberships m on m.user_id=u.id and m.authority_id=o.authority_id
    and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
   join makgotla.pack_escalation_assignment_notifications n on n.id=o.source_notification_id
    and n.authority_id=o.authority_id and n.recipient_user_id=o.recipient_user_id
   where u.id=o.recipient_user_id
    and ((o.channel='email' and u.email_confirmed_at is not null and nullif(btrim(u.email),'') is not null)
      or (o.channel='sms' and u.phone_confirmed_at is not null and nullif(btrim(u.phone),'') is not null))
  );

 return query
 with candidates as (
  select o.id,u.email,u.phone
  from makgotla.official_notification_delivery_outbox o
  join auth.users u on u.id=o.recipient_user_id
  join makgotla.official_notification_channel_consents c on c.user_id=o.recipient_user_id
   and c.authority_id=o.authority_id and c.channel=o.channel and c.category='case_assignment'
   and c.is_granted=true and c.revoked_at is null and c.identity_updated_at=u.updated_at
  join makgotla.authority_memberships m on m.user_id=o.recipient_user_id and m.authority_id=o.authority_id
   and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
  join makgotla.pack_escalation_assignment_notifications n on n.id=o.source_notification_id
   and n.authority_id=o.authority_id and n.recipient_user_id=o.recipient_user_id
  where o.attempt_count<o.max_attempts
   and ((o.status='pending' and o.next_attempt_at<=now()) or (o.status='processing' and o.locked_at<now()-interval '15 minutes'))
   and ((o.channel='email' and u.email_confirmed_at is not null and nullif(btrim(u.email),'') is not null)
     or (o.channel='sms' and u.phone_confirmed_at is not null and nullif(btrim(u.phone),'') is not null))
  order by o.next_attempt_at,o.created_at
  for update of o skip locked limit p_batch_size
 ), claimed as (
  update makgotla.official_notification_delivery_outbox o
  set status='processing',locked_at=now(),lease_token=gen_random_uuid(),attempt_count=o.attempt_count+1,updated_at=now()
  from candidates c where o.id=c.id
  returning o.id,o.authority_id,o.recipient_user_id,o.channel,o.lease_token,o.attempt_count,c.email,c.phone
 )
 select cl.id,cl.authority_id,cl.recipient_user_id,cl.channel,
  case when cl.channel='email' then cl.email else cl.phone end,cl.lease_token,cl.attempt_count
 from claimed cl;
end; $$;

revoke all on function makgotla.enqueue_official_notification_deliveries(uuid) from public,anon,authenticated;
revoke all on function makgotla.claim_official_notification_deliveries(integer) from public,anon,authenticated;
grant execute on function makgotla.enqueue_official_notification_deliveries(uuid) to service_role;
grant execute on function makgotla.claim_official_notification_deliveries(integer) to service_role;

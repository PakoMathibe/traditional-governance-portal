create or replace function makgotla.validate_official_notification_delivery(
  p_outbox_id uuid,
  p_lease_token uuid,
  p_destination text
) returns boolean
language sql
security definer
set search_path=''
as $$
  select exists (
    select 1
    from makgotla.official_notification_delivery_outbox o
    join auth.users u on u.id=o.recipient_user_id
    join makgotla.official_notification_channel_consents c
      on c.user_id=o.recipient_user_id
     and c.authority_id=o.authority_id
     and c.channel=o.channel
     and c.category='case_assignment'
     and c.is_granted=true
     and c.revoked_at is null
     and c.identity_updated_at=u.updated_at
    join makgotla.authority_memberships m
      on m.user_id=o.recipient_user_id
     and m.authority_id=o.authority_id
     and m.membership_status='active'
     and (m.starts_at is null or m.starts_at<=now())
     and (m.ends_at is null or m.ends_at>now())
    join makgotla.pack_escalation_assignment_notifications n
      on n.id=o.source_notification_id
     and n.authority_id=o.authority_id
     and n.recipient_user_id=o.recipient_user_id
    where o.id=p_outbox_id
      and o.status='processing'
      and o.lease_token=p_lease_token
      and p_destination is not null
      and (
        (o.channel='email' and u.email_confirmed_at is not null
          and nullif(btrim(u.email),'') is not null and u.email=p_destination)
        or
        (o.channel='sms' and u.phone_confirmed_at is not null
          and nullif(btrim(u.phone),'') is not null and u.phone=p_destination)
      )
  );
$$;

create or replace function makgotla.finish_official_notification_dry_run(
  p_outbox_id uuid,
  p_lease_token uuid,
  p_still_eligible boolean
) returns text
language plpgsql
security definer
set search_path=''
as $$
declare v_status text;
begin
  if p_outbox_id is null or p_lease_token is null or p_still_eligible is null then
    raise exception 'Outbox id, lease token and eligibility are required' using errcode='22023';
  end if;

  update makgotla.official_notification_delivery_outbox
  set status=case when p_still_eligible then 'pending' else 'cancelled' end,
      attempt_count=case when p_still_eligible then greatest(attempt_count-1,0) else attempt_count end,
      next_attempt_at=case when p_still_eligible then now() else next_attempt_at end,
      last_error_code=case when p_still_eligible then null else 'suppressed_final_consent_recheck' end,
      lease_token=null,
      locked_at=null,
      updated_at=now()
  where id=p_outbox_id and status='processing' and lease_token=p_lease_token
  returning status into v_status;

  return coalesce(v_status,'lease_lost');
end;
$$;

revoke all on function makgotla.validate_official_notification_delivery(uuid,uuid,text) from public,anon,authenticated;
revoke all on function makgotla.finish_official_notification_dry_run(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function makgotla.validate_official_notification_delivery(uuid,uuid,text) to service_role;
grant execute on function makgotla.finish_official_notification_dry_run(uuid,uuid,boolean) to service_role;

alter table makgotla.official_notification_delivery_outbox
  drop constraint official_notification_delivery_outbox_status_check;
alter table makgotla.official_notification_delivery_outbox
  add constraint official_notification_delivery_outbox_status_check
  check (status = any (array['pending','processing','sent','failed','cancelled','dead_letter']::text[]));

create or replace function makgotla.complete_official_notification_delivery(
  p_outbox_id uuid,
  p_lease_token uuid,
  p_provider_name text,
  p_provider_message_id text,
  p_duration_ms integer default null
) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_job makgotla.official_notification_delivery_outbox%rowtype;
begin
  if p_outbox_id is null or p_lease_token is null then
    raise exception 'Outbox id and lease token are required' using errcode='22023';
  end if;
  if p_duration_ms is not null and p_duration_ms < 0 then
    raise exception 'Duration cannot be negative' using errcode='22023';
  end if;
  if p_provider_name is not null and length(btrim(p_provider_name)) > 100 then
    raise exception 'Provider name is too long' using errcode='22023';
  end if;
  if p_provider_message_id is not null and length(btrim(p_provider_message_id)) > 255 then
    raise exception 'Provider message id is too long' using errcode='22023';
  end if;

  select * into v_job
  from makgotla.official_notification_delivery_outbox
  where id=p_outbox_id and status='processing' and lease_token=p_lease_token
  for update;

  if not found then return false; end if;

  insert into makgotla.official_notification_delivery_attempts
    (outbox_id,attempt_number,outcome,provider_name,provider_message_id,duration_ms)
  values
    (v_job.id,v_job.attempt_count,'sent',nullif(btrim(p_provider_name),''),nullif(btrim(p_provider_message_id),''),p_duration_ms);

  update makgotla.official_notification_delivery_outbox
  set status='sent',sent_at=now(),provider_name=nullif(btrim(p_provider_name),''),
      provider_message_id=nullif(btrim(p_provider_message_id),''),last_error_code=null,
      lease_token=null,locked_at=null,updated_at=now()
  where id=v_job.id;
  return true;
end;
$$;

create or replace function makgotla.fail_official_notification_delivery(
  p_outbox_id uuid,
  p_lease_token uuid,
  p_error_code text,
  p_retryable boolean,
  p_provider_name text default null,
  p_provider_message_id text default null,
  p_duration_ms integer default null
) returns text
language plpgsql security definer set search_path='' as $$
declare v_job makgotla.official_notification_delivery_outbox%rowtype;
        v_outcome text;
        v_status text;
        v_delay_seconds integer;
begin
  if p_outbox_id is null or p_lease_token is null or p_retryable is null then
    raise exception 'Outbox id, lease token and retryability are required' using errcode='22023';
  end if;
  if p_error_code is null or p_error_code !~ '^[a-zA-Z0-9_.:-]{1,100}$' then
    raise exception 'A safe error code (1-100 characters) is required' using errcode='22023';
  end if;
  if p_duration_ms is not null and p_duration_ms < 0 then
    raise exception 'Duration cannot be negative' using errcode='22023';
  end if;
  if p_provider_name is not null and length(btrim(p_provider_name)) > 100 then
    raise exception 'Provider name is too long' using errcode='22023';
  end if;
  if p_provider_message_id is not null and length(btrim(p_provider_message_id)) > 255 then
    raise exception 'Provider message id is too long' using errcode='22023';
  end if;

  select * into v_job
  from makgotla.official_notification_delivery_outbox
  where id=p_outbox_id and status='processing' and lease_token=p_lease_token
  for update;

  if not found then return 'lease_lost'; end if;

  v_outcome := case when p_retryable then 'retryable_failure' else 'permanent_failure' end;
  if not p_retryable then
    v_status := 'failed';
  elsif v_job.attempt_count >= v_job.max_attempts then
    v_status := 'dead_letter';
  else
    v_status := 'pending';
  end if;

  insert into makgotla.official_notification_delivery_attempts
    (outbox_id,attempt_number,outcome,provider_name,provider_message_id,error_code,duration_ms)
  values
    (v_job.id,v_job.attempt_count,v_outcome,nullif(btrim(p_provider_name),''),
     nullif(btrim(p_provider_message_id),''),p_error_code,p_duration_ms);

  v_delay_seconds := least(21600, (60 * power(5, greatest(v_job.attempt_count - 1,0)))::integer);
  update makgotla.official_notification_delivery_outbox
  set status=v_status,
      next_attempt_at=case when v_status='pending' then now()+make_interval(secs=>v_delay_seconds) else next_attempt_at end,
      provider_name=coalesce(nullif(btrim(p_provider_name),''),provider_name),
      provider_message_id=coalesce(nullif(btrim(p_provider_message_id),''),provider_message_id),
      last_error_code=p_error_code,lease_token=null,locked_at=null,updated_at=now()
  where id=v_job.id;
  return v_status;
end;
$$;

create or replace function makgotla.recover_expired_official_notification_delivery_leases(
  p_batch_size integer default 50
) returns integer
language plpgsql security definer set search_path='' as $$
declare v_job record; v_count integer:=0; v_status text; v_delay_seconds integer;
begin
  if p_batch_size is null or p_batch_size<1 or p_batch_size>200 then
    raise exception 'Batch size must be between 1 and 200' using errcode='22023';
  end if;

  for v_job in
    select id,attempt_count,max_attempts
    from makgotla.official_notification_delivery_outbox
    where status='processing' and locked_at < now()-interval '15 minutes'
    order by locked_at
    for update skip locked
    limit p_batch_size
  loop
    v_status := case when v_job.attempt_count >= v_job.max_attempts then 'dead_letter' else 'pending' end;
    v_delay_seconds := least(21600,(60 * power(5,greatest(v_job.attempt_count-1,0)))::integer);
    insert into makgotla.official_notification_delivery_attempts
      (outbox_id,attempt_number,outcome,error_code)
    values (v_job.id,v_job.attempt_count,'retryable_failure','worker_lease_expired')
    on conflict (outbox_id,attempt_number) do nothing;

    update makgotla.official_notification_delivery_outbox
    set status=v_status,
        next_attempt_at=case when v_status='pending' then now()+make_interval(secs=>v_delay_seconds) else next_attempt_at end,
        last_error_code='worker_lease_expired',lease_token=null,locked_at=null,updated_at=now()
    where id=v_job.id;
    v_count:=v_count+1;
  end loop;
  return v_count;
end;
$$;

revoke all on function makgotla.complete_official_notification_delivery(uuid,uuid,text,text,integer) from public,anon,authenticated;
revoke all on function makgotla.fail_official_notification_delivery(uuid,uuid,text,boolean,text,text,integer) from public,anon,authenticated;
revoke all on function makgotla.recover_expired_official_notification_delivery_leases(integer) from public,anon,authenticated;
grant execute on function makgotla.complete_official_notification_delivery(uuid,uuid,text,text,integer) to service_role;
grant execute on function makgotla.fail_official_notification_delivery(uuid,uuid,text,boolean,text,text,integer) to service_role;
grant execute on function makgotla.recover_expired_official_notification_delivery_leases(integer) to service_role;

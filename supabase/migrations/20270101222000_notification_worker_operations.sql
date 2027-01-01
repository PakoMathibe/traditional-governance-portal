create table if not exists makgotla.official_notification_worker_runs (
  id uuid primary key default gen_random_uuid(),
  trigger_source text not null check (trigger_source in ('scheduled','manual')),
  status text not null check (status in ('running','completed','failed','skipped')),
  skip_reason text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  claimed_count integer not null default 0 check (claimed_count >= 0),
  eligible_count integer not null default 0 check (eligible_count >= 0),
  suppressed_count integer not null default 0 check (suppressed_count >= 0),
  lease_lost_count integer not null default 0 check (lease_lost_count >= 0),
  deferred_count integer not null default 0 check (deferred_count >= 0),
  provider_submission_count integer not null default 0 check (provider_submission_count = 0),
  messages_sent_count integer not null default 0 check (messages_sent_count = 0),
  error_code text
);
create index if not exists official_notification_worker_runs_started_idx
  on makgotla.official_notification_worker_runs (started_at desc);
create table if not exists makgotla.official_notification_worker_control (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  paused boolean not null default true,
  batch_size integer not null default 10 check (batch_size between 1 and 10),
  min_interval_seconds integer not null default 900 check (min_interval_seconds between 900 and 86400),
  last_started_at timestamptz,
  active_run_id uuid references makgotla.official_notification_worker_runs(id),
  active_run_lease_until timestamptz,
  updated_at timestamptz not null default now()
);
insert into makgotla.official_notification_worker_control(singleton)
values (true) on conflict (singleton) do nothing;
create table if not exists makgotla.official_notification_worker_control_events (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('pause','resume','enable','disable','configure')),
  previous_settings jsonb not null,
  new_settings jsonb not null,
  changed_at timestamptz not null default now()
);
alter table makgotla.official_notification_worker_runs enable row level security;
alter table makgotla.official_notification_worker_control enable row level security;
alter table makgotla.official_notification_worker_control_events enable row level security;
revoke all on makgotla.official_notification_worker_runs from public,anon,authenticated;
revoke all on makgotla.official_notification_worker_control from public,anon,authenticated;
revoke all on makgotla.official_notification_worker_control_events from public,anon,authenticated;

create or replace function makgotla.begin_official_notification_worker_run(p_trigger_source text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_control makgotla.official_notification_worker_control%rowtype; v_run_id uuid; v_reason text;
begin
  if p_trigger_source not in ('scheduled','manual') then raise exception 'Invalid worker trigger source' using errcode='22023'; end if;
  select * into v_control from makgotla.official_notification_worker_control where singleton=true for update;
  if not found then raise exception 'Worker control record is missing'; end if;
  if not v_control.enabled then v_reason := 'disabled';
  elsif v_control.paused then v_reason := 'paused';
  elsif v_control.active_run_id is not null and v_control.active_run_lease_until > now() then v_reason := 'already_running';
  elsif v_control.last_started_at is not null and v_control.last_started_at > now() - make_interval(secs => v_control.min_interval_seconds) then v_reason := 'minimum_interval';
  end if;
  if v_reason is not null then
    insert into makgotla.official_notification_worker_runs(trigger_source,status,skip_reason,finished_at)
    values (p_trigger_source,'skipped',v_reason,now()) returning id into v_run_id;
    return jsonb_build_object('should_run',false,'reason',v_reason,'run_id',v_run_id,'batch_size',v_control.batch_size);
  end if;
  if v_control.active_run_id is not null then
    update makgotla.official_notification_worker_runs set status='failed',finished_at=now(),error_code='worker_run_lease_expired'
    where id=v_control.active_run_id and status='running';
  end if;
  insert into makgotla.official_notification_worker_runs(trigger_source,status)
  values (p_trigger_source,'running') returning id into v_run_id;
  update makgotla.official_notification_worker_control
  set active_run_id=v_run_id,active_run_lease_until=now()+interval '2 minutes',last_started_at=now(),updated_at=now()
  where singleton=true;
  return jsonb_build_object('should_run',true,'reason',null,'run_id',v_run_id,'batch_size',v_control.batch_size);
end;
$$;

create or replace function makgotla.finish_official_notification_worker_run(
  p_run_id uuid,p_status text,p_metrics jsonb,p_error_code text default null
) returns boolean language plpgsql security definer set search_path=''
as $$
declare v_updated integer;
begin
  if p_run_id is null or p_status not in ('completed','failed') then raise exception 'Invalid worker run completion' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(p_metrics,'{}'::jsonb)) <> 'object' then raise exception 'Worker metrics must be an object' using errcode='22023'; end if;
  update makgotla.official_notification_worker_runs
  set status=p_status,finished_at=now(),
      claimed_count=least(1000,greatest(0,coalesce((p_metrics->>'claimed')::integer,0))),
      eligible_count=least(1000,greatest(0,coalesce((p_metrics->>'eligible')::integer,0))),
      suppressed_count=least(1000,greatest(0,coalesce((p_metrics->>'suppressed')::integer,0))),
      lease_lost_count=least(1000,greatest(0,coalesce((p_metrics->>'lease_lost')::integer,0))),
      deferred_count=least(1000,greatest(0,coalesce((p_metrics->>'deferred')::integer,0))),
      provider_submission_count=0,messages_sent_count=0,
      error_code=case when p_status='failed' then left(coalesce(p_error_code,'worker_failed'),80) else null end
  where id=p_run_id and status='running';
  get diagnostics v_updated = row_count;
  update makgotla.official_notification_worker_control
  set active_run_id=null,active_run_lease_until=null,updated_at=now()
  where singleton=true and active_run_id=p_run_id;
  return v_updated=1;
end;
$$;

create or replace function makgotla.get_official_notification_worker_status()
returns jsonb language sql security definer set search_path=''
as $$
select jsonb_build_object(
 'control',(select jsonb_build_object('enabled',c.enabled,'paused',c.paused,'batch_size',c.batch_size,
  'min_interval_seconds',c.min_interval_seconds,'last_started_at',c.last_started_at,
  'active_run',c.active_run_id is not null and c.active_run_lease_until>now(),'updated_at',c.updated_at)
  from makgotla.official_notification_worker_control c where c.singleton=true),
 'last_24_hours',(select jsonb_build_object('runs',count(*),'completed',count(*) filter(where status='completed'),
  'failed',count(*) filter(where status='failed'),'skipped',count(*) filter(where status='skipped'),
  'claimed',coalesce(sum(claimed_count),0),'eligible',coalesce(sum(eligible_count),0),
  'suppressed',coalesce(sum(suppressed_count),0),'deferred',coalesce(sum(deferred_count),0),
  'messages_sent',coalesce(sum(messages_sent_count),0))
  from makgotla.official_notification_worker_runs where started_at>=now()-interval '24 hours'),
 'recent_runs',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'trigger_source',r.trigger_source,
  'status',r.status,'skip_reason',r.skip_reason,'started_at',r.started_at,'finished_at',r.finished_at,
  'claimed',r.claimed_count,'eligible',r.eligible_count,'suppressed',r.suppressed_count,
  'lease_lost',r.lease_lost_count,'deferred',r.deferred_count,'messages_sent',r.messages_sent_count,
  'error_code',r.error_code) order by r.started_at desc),'[]'::jsonb)
  from (select * from makgotla.official_notification_worker_runs order by started_at desc limit 20) r)
);
$$;

create or replace function makgotla.set_official_notification_worker_control(
 p_action text,p_batch_size integer default null,p_min_interval_seconds integer default null
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_before jsonb; v_after jsonb;
begin
 if p_action not in ('pause','resume','enable','disable','configure') then raise exception 'Invalid worker control action' using errcode='22023'; end if;
 if p_batch_size is not null and p_batch_size not between 1 and 10 then raise exception 'Batch size must be between 1 and 10' using errcode='22023'; end if;
 if p_min_interval_seconds is not null and p_min_interval_seconds not between 900 and 86400 then raise exception 'Minimum interval must be between 900 and 86400 seconds' using errcode='22023'; end if;
 select jsonb_build_object('enabled',enabled,'paused',paused,'batch_size',batch_size,'min_interval_seconds',min_interval_seconds)
 into v_before from makgotla.official_notification_worker_control where singleton=true for update;
 update makgotla.official_notification_worker_control
 set enabled=case p_action when 'enable' then true when 'disable' then false else enabled end,
     paused=case p_action when 'pause' then true when 'resume' then false else paused end,
     batch_size=coalesce(p_batch_size,batch_size),
     min_interval_seconds=coalesce(p_min_interval_seconds,min_interval_seconds),updated_at=now()
 where singleton=true;
 select jsonb_build_object('enabled',enabled,'paused',paused,'batch_size',batch_size,'min_interval_seconds',min_interval_seconds)
 into v_after from makgotla.official_notification_worker_control where singleton=true;
 insert into makgotla.official_notification_worker_control_events(action,previous_settings,new_settings)
 values (p_action,v_before,v_after);
 return makgotla.get_official_notification_worker_status();
end;
$$;

revoke all on function makgotla.begin_official_notification_worker_run(text) from public,anon,authenticated;
revoke all on function makgotla.finish_official_notification_worker_run(uuid,text,jsonb,text) from public,anon,authenticated;
revoke all on function makgotla.get_official_notification_worker_status() from public,anon,authenticated;
revoke all on function makgotla.set_official_notification_worker_control(text,integer,integer) from public,anon,authenticated;
grant execute on function makgotla.begin_official_notification_worker_run(text) to service_role;
grant execute on function makgotla.finish_official_notification_worker_run(uuid,text,jsonb,text) to service_role;
grant execute on function makgotla.get_official_notification_worker_status() to service_role;
grant execute on function makgotla.set_official_notification_worker_control(text,integer,integer) to service_role;

alter table makgotla.official_notification_worker_control_events
  add column if not exists actor_user_id uuid references auth.users(id) on delete set null,
  add column if not exists actor_source text not null default 'platform_admin'
    check (actor_source in ('platform_admin','worker_secret'));
drop function if exists makgotla.set_official_notification_worker_control(text,integer,integer);
create or replace function makgotla.set_official_notification_worker_control(
 p_action text,p_batch_size integer default null,p_min_interval_seconds integer default null,
 p_actor_user_id uuid default null,p_actor_source text default 'platform_admin'
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_before jsonb; v_after jsonb;
begin
 if p_action not in ('pause','resume','enable','disable','configure') then raise exception 'Invalid worker control action' using errcode='22023'; end if;
 if p_actor_source not in ('platform_admin','worker_secret') then raise exception 'Invalid worker control actor source' using errcode='22023'; end if;
 if p_actor_source='platform_admin' and p_actor_user_id is null then raise exception 'Platform administrator identity is required' using errcode='22023'; end if;
 if p_actor_source='worker_secret' and p_actor_user_id is not null then raise exception 'Secret-controlled actions cannot impersonate a user' using errcode='22023'; end if;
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
 insert into makgotla.official_notification_worker_control_events(action,previous_settings,new_settings,actor_user_id,actor_source)
 values (p_action,v_before,v_after,p_actor_user_id,p_actor_source);
 return makgotla.get_official_notification_worker_status();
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
  from (select * from makgotla.official_notification_worker_runs order by started_at desc limit 20) r),
 'control_history',(select coalesce(jsonb_agg(jsonb_build_object('action',e.action,
  'actor_source',e.actor_source,'actor_user_id',e.actor_user_id,'changed_at',e.changed_at,
  'previous_settings',e.previous_settings,'new_settings',e.new_settings)
  order by e.changed_at desc),'[]'::jsonb)
  from (select * from makgotla.official_notification_worker_control_events order by changed_at desc limit 20) e)
);
$$;
revoke all on function makgotla.set_official_notification_worker_control(text,integer,integer,uuid,text) from public,anon,authenticated;
grant execute on function makgotla.set_official_notification_worker_control(text,integer,integer,uuid,text) to service_role;
revoke all on function makgotla.get_official_notification_worker_status() from public,anon,authenticated;
grant execute on function makgotla.get_official_notification_worker_status() to service_role;

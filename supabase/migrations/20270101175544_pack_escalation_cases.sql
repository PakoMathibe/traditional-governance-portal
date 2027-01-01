create table makgotla.pack_escalation_cases (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 publication_id uuid not null references makgotla.governance_meeting_pack_publications(id),
 status text not null default 'open' check(status in ('open','in_progress','resolved')),
 assigned_user_id uuid references auth.users(id),
 resolution text,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(publication_id)
);
create table makgotla.pack_escalation_case_events (
 id uuid primary key default gen_random_uuid(),
 case_id uuid not null references makgotla.pack_escalation_cases(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 actor_id uuid not null references auth.users(id),
 status text not null,
 assigned_user_id uuid references auth.users(id),
 note text not null,
 created_at timestamptz not null default now()
);
create index on makgotla.pack_escalation_cases(authority_id);
create index on makgotla.pack_escalation_cases(assigned_user_id);
create index on makgotla.pack_escalation_case_events(case_id,created_at);
create index on makgotla.pack_escalation_case_events(authority_id);
alter table makgotla.pack_escalation_cases enable row level security;
alter table makgotla.pack_escalation_case_events enable row level security;
revoke all on makgotla.pack_escalation_cases,makgotla.pack_escalation_case_events from anon,authenticated;
grant select on makgotla.pack_escalation_cases,makgotla.pack_escalation_case_events to authenticated;
create policy case_read on makgotla.pack_escalation_cases for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy case_event_read on makgotla.pack_escalation_case_events for select to authenticated using (private.has_authority_admin_access(authority_id));
create function makgotla.save_pack_escalation_case(p_publication uuid,p_status text,p_assignee uuid,p_note text,p_expected timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid; c makgotla.pack_escalation_cases%rowtype; result uuid;
begin
 select authority_id into a from makgotla.governance_meeting_pack_publications where id=p_publication;
 if a is null or not private.has_authority_admin_access(a) then raise exception 'Not authorised'; end if;
 if p_status not in ('open','in_progress','resolved') or p_status is null or length(trim(coalesce(p_note,'')))<1 or length(p_note)>4000 then raise exception 'Invalid case details'; end if;
 if p_assignee is not null and not exists(select 1 from makgotla.authority_memberships m where m.authority_id=a and m.user_id=p_assignee and m.membership_status='active' and m.role_code in ('authority_admin','governance_official') and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())) then raise exception 'Invalid assignee'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_publication::text,0));
 select * into c from makgotla.pack_escalation_cases where publication_id=p_publication for update;
 if found then
   if p_expected is distinct from c.updated_at then raise exception 'Case changed; refresh and retry'; end if;
   if c.status='resolved' and p_status<>'resolved' then raise exception 'Resolved cases cannot be reopened'; end if;
   update makgotla.pack_escalation_cases set status=p_status,assigned_user_id=p_assignee,resolution=case when p_status='resolved' then trim(p_note) else null end,updated_at=clock_timestamp() where id=c.id returning id into result;
 else
   if p_expected is not null or p_status<>'open' then raise exception 'New case must be open'; end if;
   insert into makgotla.pack_escalation_cases(authority_id,publication_id,assigned_user_id,created_by) values(a,p_publication,p_assignee,auth.uid()) returning id into result;
 end if;
 insert into makgotla.pack_escalation_case_events(case_id,authority_id,actor_id,status,assigned_user_id,note) values(result,a,auth.uid(),p_status,p_assignee,trim(p_note));
 return result;
end $$;
revoke all on function makgotla.save_pack_escalation_case(uuid,text,uuid,text,timestamptz) from public,anon;
grant execute on function makgotla.save_pack_escalation_case(uuid,text,uuid,text,timestamptz) to authenticated;
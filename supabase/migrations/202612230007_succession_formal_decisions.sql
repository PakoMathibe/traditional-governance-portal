create table makgotla.succession_hearing_decisions (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 hearing_id uuid not null unique references makgotla.land_succession_hearings(id),
 finding text not null, decision text not null, reasons text not null,
 evidence_ids uuid[] not null default '{}',
 status text not null default 'draft' check(status in ('draft','published')),
 created_by uuid not null references auth.users(id),
 updated_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 published_by uuid references auth.users(id), published_at timestamptz
);
create table makgotla.succession_decision_history (
 id bigint generated always as identity primary key,
 decision_id uuid not null references makgotla.succession_hearing_decisions(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 event text not null, actor_id uuid not null references auth.users(id),
 occurred_at timestamptz not null default now(),
 snapshot jsonb not null
);
alter table makgotla.succession_hearing_decisions enable row level security;
alter table makgotla.succession_decision_history enable row level security;
create policy decision_admin_read on makgotla.succession_hearing_decisions for select to authenticated
 using (private.has_authority_admin_access(authority_id));
create policy decision_participant_read on makgotla.succession_hearing_decisions for select to authenticated
 using (status='published' and exists(select 1 from makgotla.land_succession_hearing_participants p
 where p.hearing_id=succession_hearing_decisions.hearing_id and p.authority_id=succession_hearing_decisions.authority_id
 and makgotla.is_notification_recipient(p.authority_id,p.person_id)));
create policy decision_history_admin_read on makgotla.succession_decision_history for select to authenticated
 using (private.has_authority_admin_access(authority_id));
grant select on makgotla.succession_hearing_decisions,makgotla.succession_decision_history to authenticated;
create function makgotla.save_succession_decision(h uuid, f text, d text, r text, e uuid[], publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid; v uuid; s text; actor uuid := auth.uid();
begin
 select authority_id,hearing_status into a,s from makgotla.land_succession_hearings where id=h for update;
 if a is null or actor is null or not private.has_authority_admin_access(a) then raise exception 'Not authorised'; end if;
 if s <> 'held' then raise exception 'Hearing must be held'; end if;
 if length(trim(coalesce(f,''))) not between 2 and 4000 or length(trim(coalesce(d,''))) not between 2 and 4000 or length(trim(coalesce(r,''))) not between 2 and 4000 then raise exception 'Invalid decision'; end if;
 if cardinality(coalesce(e,'{}'))>100 or exists(select 1 from unnest(coalesce(e,'{}')) x(id) where not exists
 (select 1 from makgotla.land_succession_evidence z join makgotla.land_succession_hearings y on y.id=h
 where z.id=x.id and z.authority_id=a and z.change_request_id=y.change_request_id and (z.hearing_id is null or z.hearing_id=h) and z.review_status='verified')) then raise exception 'Invalid evidence'; end if;
 select id,status into v,s from makgotla.succession_hearing_decisions where hearing_id=h for update;
 if s='published' then raise exception 'Already published'; end if;
 if publish and (v is null or not exists(select 1 from makgotla.succession_hearing_decisions where id=v and finding=trim(f) and decision=trim(d) and reasons=trim(r) and evidence_ids=coalesce(e,'{}'))) then raise exception 'Save draft before publishing'; end if;
 if v is null then
 insert into makgotla.succession_hearing_decisions(authority_id,hearing_id,finding,decision,reasons,evidence_ids,created_by,updated_by)
 values(a,h,trim(f),trim(d),trim(r),coalesce(e,'{}'),actor,actor) returning id into v;
 else
 update makgotla.succession_hearing_decisions set finding=trim(f),decision=trim(d),reasons=trim(r),evidence_ids=coalesce(e,'{}'),updated_by=actor,updated_at=now(),
 status=case when publish then 'published' else 'draft' end,published_by=case when publish then actor end,published_at=case when publish then now() end where id=v;
 end if;
 insert into makgotla.succession_decision_history(decision_id,authority_id,event,actor_id,snapshot)
 select v,a,case when publish then 'published' else 'draft_saved' end,actor,to_jsonb(t) from makgotla.succession_hearing_decisions t where t.id=v;
 if publish then
 insert into makgotla.succession_notifications(authority_id,person_id,hearing_id,event_type,message)
 select distinct a,p.person_id,h,'hearing_outcome','A formal hearing decision has been published. View it in your succession inbox.'
 from makgotla.land_succession_hearing_participants p where p.hearing_id=h and p.authority_id=a;
 end if;
 return v;
end $$;
revoke all on function makgotla.save_succession_decision(uuid,text,text,text,uuid[],boolean) from public;
grant execute on function makgotla.save_succession_decision(uuid,text,text,text,uuid[],boolean) to authenticated;;
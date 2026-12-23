create table makgotla.succession_decision_appeals (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 decision_id uuid not null references makgotla.succession_hearing_decisions(id),
 person_id uuid not null references makgotla.people(id),
 grounds text not null check(length(trim(grounds)) between 10 and 4000),
 evidence_statement text not null default '' check(length(evidence_statement)<=4000),
 submitted_by uuid not null references auth.users(id),
 submitted_at timestamptz not null default now(),
 status text not null default 'submitted' check(status in ('submitted','decided')),
 outcome text check(outcome in ('upheld','amended','reversed','referred_back')),
 reasons text, decided_by uuid references auth.users(id), decided_at timestamptz,
 unique(decision_id,person_id),
 check((status='submitted' and outcome is null and decided_by is null and decided_at is null) or
 (status='decided' and outcome is not null and length(trim(reasons)) between 10 and 4000 and decided_by is not null and decided_at is not null))
);
create table makgotla.succession_appeal_history (
 id bigint generated always as identity primary key,
 appeal_id uuid not null references makgotla.succession_decision_appeals(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 event text not null, actor_id uuid not null references auth.users(id),
 occurred_at timestamptz not null default now(), snapshot jsonb not null
);
alter table makgotla.succession_decision_appeals enable row level security;
alter table makgotla.succession_appeal_history enable row level security;
create policy appeal_read on makgotla.succession_decision_appeals for select to authenticated using
 (private.has_authority_admin_access(authority_id) or makgotla.is_notification_recipient(authority_id,person_id));
create policy appeal_history_read on makgotla.succession_appeal_history for select to authenticated using(private.has_authority_admin_access(authority_id));
grant select on makgotla.succession_decision_appeals,makgotla.succession_appeal_history to authenticated;
create function makgotla.submit_succession_appeal(d uuid,p uuid,g text,e text)
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid; h uuid; v uuid; actor uuid:=auth.uid();
begin
 select authority_id,hearing_id into a,h from makgotla.succession_hearing_decisions where id=d and status='published';
 if a is null or actor is null or not makgotla.is_notification_recipient(a,p) or not exists
 (select 1 from makgotla.land_succession_hearing_participants where authority_id=a and hearing_id=h and person_id=p)
 then raise exception 'Not authorised'; end if;
 if length(trim(coalesce(g,''))) not between 10 and 4000 or length(coalesce(e,''))>4000 then raise exception 'Invalid grounds'; end if;
 insert into makgotla.succession_decision_appeals(authority_id,decision_id,person_id,grounds,evidence_statement,submitted_by)
 values(a,d,p,trim(g),trim(coalesce(e,'')),actor) returning id into v;
 insert into makgotla.succession_appeal_history(appeal_id,authority_id,event,actor_id,snapshot)
 select v,a,'submitted',actor,to_jsonb(t) from makgotla.succession_decision_appeals t where id=v;
 return v;
end $$;
create function makgotla.decide_succession_appeal(v uuid,o text,r text)
returns void language plpgsql security definer set search_path='' as $$
declare a uuid; p uuid; h uuid; original_actor uuid; s text; actor uuid:=auth.uid();
begin
 select x.authority_id,x.person_id,x.status,d.hearing_id,d.published_by into a,p,s,h,original_actor
 from makgotla.succession_decision_appeals x join makgotla.succession_hearing_decisions d on d.id=x.decision_id
 where x.id=v for update of x;
 if a is null or actor is null or not private.has_authority_admin_access(a) or actor=original_actor then raise exception 'Independent authority administrator required'; end if;
 if s<>'submitted' or o not in ('upheld','amended','reversed','referred_back') or length(trim(coalesce(r,''))) not between 10 and 4000 then raise exception 'Invalid outcome'; end if;
 update makgotla.succession_decision_appeals set status='decided',outcome=o,reasons=trim(r),decided_by=actor,decided_at=now() where id=v;
 insert into makgotla.succession_appeal_history(appeal_id,authority_id,event,actor_id,snapshot)
 select v,a,'decided',actor,to_jsonb(t) from makgotla.succession_decision_appeals t where id=v;
 insert into makgotla.succession_notifications(authority_id,person_id,hearing_id,event_type,message)
 values(a,p,h,'issue_resolution','Your succession appeal has an outcome. View it in your succession inbox.');
end $$;
revoke all on function makgotla.submit_succession_appeal(uuid,uuid,text,text),makgotla.decide_succession_appeal(uuid,text,text) from public;
grant execute on function makgotla.submit_succession_appeal(uuid,uuid,text,text),makgotla.decide_succession_appeal(uuid,text,text) to authenticated;
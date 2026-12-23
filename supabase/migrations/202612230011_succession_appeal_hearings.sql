create table makgotla.succession_appeal_hearings (
 id uuid primary key default gen_random_uuid(),
 appeal_id uuid not null unique references makgotla.succession_decision_appeals(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 reviewer_id uuid not null references auth.users(id),
 scheduled_at timestamptz not null, venue text not null check(length(trim(venue)) between 2 and 500),
 status text not null default 'scheduled' check(status in ('scheduled','held','adjudicated')),
 minutes text, recommendation text check(recommendation in ('upheld','amended','reversed','referred_back')),
 reasons text, adjudicated_at timestamptz, created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
alter table makgotla.succession_appeal_hearings enable row level security;
create policy appeal_hearing_admin on makgotla.succession_appeal_hearings for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy appeal_hearing_reviewer on makgotla.succession_appeal_hearings for select to authenticated using(reviewer_id=auth.uid() and exists(select 1 from makgotla.authority_memberships m where m.authority_id=succession_appeal_hearings.authority_id and m.user_id=auth.uid() and m.role_code='authority_admin' and m.membership_status='active' and m.governance_unit_id is null));
grant select on makgotla.succession_appeal_hearings to authenticated;
create function makgotla.schedule_appeal_hearing(v uuid, reviewer uuid, at_time timestamptz, place text)
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid; original_actor uuid; p uuid; h uuid; result uuid; actor uuid:=auth.uid();
begin
 select x.authority_id,d.published_by,x.person_id,d.hearing_id into a,original_actor,p,h
 from makgotla.succession_decision_appeals x join makgotla.succession_hearing_decisions d on d.id=x.decision_id
 where x.id=v and x.status='submitted' for update of x;
 if a is null or actor is null or not private.has_authority_admin_access(a) or reviewer=original_actor or reviewer is null
 or not exists(select 1 from makgotla.authority_memberships m where m.authority_id=a and m.user_id=reviewer and m.role_code='authority_admin' and m.governance_unit_id is null and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 then raise exception 'Independent reviewer required'; end if;
 if at_time is null or at_time<=now() or length(trim(coalesce(place,''))) not between 2 and 500 then raise exception 'Invalid hearing'; end if;
 insert into makgotla.succession_appeal_hearings(appeal_id,authority_id,reviewer_id,scheduled_at,venue,created_by)
 values(v,a,reviewer,at_time,trim(place),actor) returning id into result;
 insert into makgotla.succession_appeal_history(appeal_id,authority_id,event,actor_id,snapshot)
 select v,a,'hearing_scheduled',actor,to_jsonb(t) from makgotla.succession_appeal_hearings t where id=result;
 insert into makgotla.succession_notifications(authority_id,person_id,hearing_id,event_type,message)
 values(a,p,h,'issue_resolution','An appeal hearing has been scheduled. Check your appeal workspace for details.');
 return result;
end $$;
create function makgotla.adjudicate_appeal_hearing(v uuid, minutes_text text, outcome_text text, reasons_text text)
returns void language plpgsql security definer set search_path='' as $$
declare a uuid; appeal uuid; actor uuid:=auth.uid();
begin
 select t.authority_id,t.appeal_id into a,appeal from makgotla.succession_appeal_hearings t
 join makgotla.succession_decision_appeals x on x.id=t.appeal_id
 where t.id=v and t.reviewer_id=actor and t.status='scheduled' and t.scheduled_at<=now() and x.status='submitted' for update of t,x;
 if a is null or not private.has_authority_admin_access(a) then raise exception 'Assigned reviewer required'; end if;
 if length(trim(coalesce(minutes_text,''))) not between 10 and 8000 or length(trim(coalesce(reasons_text,''))) not between 10 and 4000 or outcome_text is null or outcome_text not in ('upheld','amended','reversed','referred_back') then raise exception 'Invalid adjudication'; end if;
 update makgotla.succession_appeal_hearings set status='adjudicated',minutes=trim(minutes_text),recommendation=outcome_text,reasons=trim(reasons_text),adjudicated_at=now() where id=v;
 insert into makgotla.succession_appeal_history(appeal_id,authority_id,event,actor_id,snapshot)
 select appeal,a,'hearing_adjudicated',actor,to_jsonb(t) from makgotla.succession_appeal_hearings t where id=v;
 perform makgotla.decide_succession_appeal(appeal,outcome_text,reasons_text);
end $$;
create function makgotla.require_appeal_hearing_review() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.status='submitted' and new.status='decided' and exists(select 1 from makgotla.succession_appeal_hearings h where h.appeal_id=old.id and (h.status<>'adjudicated' or h.reviewer_id<>new.decided_by or h.recommendation<>new.outcome)) then raise exception 'Assigned hearing adjudication required'; end if;
 return new;
end $$;
create trigger appeal_hearing_review before update on makgotla.succession_decision_appeals for each row execute function makgotla.require_appeal_hearing_review();
revoke all on function makgotla.schedule_appeal_hearing(uuid,uuid,timestamptz,text),makgotla.adjudicate_appeal_hearing(uuid,text,text,text),makgotla.require_appeal_hearing_review() from public;
grant execute on function makgotla.schedule_appeal_hearing(uuid,uuid,timestamptz,text),makgotla.adjudicate_appeal_hearing(uuid,text,text,text) to authenticated;
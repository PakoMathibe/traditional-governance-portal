-- Family member participation, evidence references and independent objection resolution.
-- Additive only: does not modify allocations, occupancies or prior decisions.
create table if not exists makgotla.succession_family_responses (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 participant_id uuid not null unique references makgotla.succession_family_participants(id),
 user_id uuid not null references auth.users(id),
 response text not null check (response in ('consents','objects','no_position')),
 statement text not null check (length(btrim(statement)) between 10 and 4000),
 evidence_reference text,
 submitted_at timestamptz not null default now(),
 review_status text not null default 'not_required' check (review_status in ('not_required','pending','resolved','not_upheld')),
 review_note text,
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 check ((response='objects' and review_status in ('pending','resolved','not_upheld')) or (response<>'objects' and review_status='not_required')),
 check ((review_status in ('resolved','not_upheld') and reviewed_by is not null and reviewed_at is not null and length(btrim(coalesce(review_note,''))) between 10 and 4000) or (review_status in ('not_required','pending') and reviewed_by is null and reviewed_at is null and review_note is null)),
 check (response<>'objects' or length(btrim(coalesce(evidence_reference,''))) between 5 and 2000)
);
create index if not exists succession_family_responses_authority_review_idx on makgotla.succession_family_responses(authority_id,review_status,submitted_at desc);
alter table makgotla.succession_family_responses enable row level security;
drop policy if exists succession_family_responses_admin_read on makgotla.succession_family_responses;
create policy succession_family_responses_admin_read on makgotla.succession_family_responses for select to authenticated using (private.has_authority_admin_access(authority_id));
revoke all on makgotla.succession_family_responses from public, anon, authenticated;
grant select on makgotla.succession_family_responses to authenticated;

create or replace function makgotla.my_succession_family_invitations()
returns table (participant_id uuid, appeal_id uuid, relationship text, nomination_status text, response text, statement text, evidence_reference text, review_status text, review_note text, submitted_at timestamptz)
language sql stable security definer set search_path=''
as $$
 select p.id,p.appeal_id,p.relationship,p.status,r.response,r.statement,r.evidence_reference,r.review_status,r.review_note,r.submitted_at
 from makgotla.succession_family_participants p
 join makgotla.person_account_links l on l.authority_id=p.authority_id and l.person_id=p.person_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified'
 left join makgotla.succession_family_responses r on r.participant_id=p.id
 where auth.uid() is not null and p.status='verified'
 order by p.nominated_at desc
$$;
revoke all on function makgotla.my_succession_family_invitations() from public, anon;
grant execute on function makgotla.my_succession_family_invitations() to authenticated;

create or replace function makgotla.submit_succession_family_response(p_participant_id uuid,p_response text,p_statement text,p_evidence_reference text default null)
returns uuid language plpgsql security definer set search_path=''
as $$
declare p makgotla.succession_family_participants; result uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into p from makgotla.succession_family_participants where id=p_participant_id and status='verified' for update;
 if not found or not exists (select 1 from makgotla.person_account_links l where l.authority_id=p.authority_id and l.person_id=p.person_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified') then raise exception 'Verified family invitation unavailable'; end if;
 if p_response not in ('consents','objects','no_position') or p_statement is null or length(btrim(p_statement)) not between 10 and 4000 then raise exception 'Invalid response'; end if;
 if p_response='objects' and length(btrim(coalesce(p_evidence_reference,''))) not between 5 and 2000 then raise exception 'An objection must include an evidence reference or supporting information'; end if;
 insert into makgotla.succession_family_responses(authority_id,participant_id,user_id,response,statement,evidence_reference,review_status)
 values (p.authority_id,p.id,auth.uid(),p_response,btrim(p_statement),nullif(btrim(p_evidence_reference),''),case when p_response='objects' then 'pending' else 'not_required' end)
 returning id into result;
 return result;
end
$$;
revoke all on function makgotla.submit_succession_family_response(uuid,text,text,text) from public, anon;
grant execute on function makgotla.submit_succession_family_response(uuid,text,text,text) to authenticated;

create or replace function makgotla.review_succession_family_objection(p_response_id uuid,p_decision text,p_note text)
returns void language plpgsql security definer set search_path=''
as $$
declare r makgotla.succession_family_responses; p makgotla.succession_family_participants;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into r from makgotla.succession_family_responses where id=p_response_id for update;
 if not found or not private.has_authority_admin_access(r.authority_id) then raise exception 'Authority administrator required'; end if;
 select * into p from makgotla.succession_family_participants where id=r.participant_id;
 if p.nominated_by=auth.uid() or r.user_id=auth.uid() then raise exception 'Independent reviewer required'; end if;
 if r.response<>'objects' or r.review_status<>'pending' or p_decision not in ('resolved','not_upheld') or p_note is null or length(btrim(p_note)) not between 10 and 4000 then raise exception 'Invalid objection review'; end if;
 update makgotla.succession_family_responses set review_status=p_decision,review_note=btrim(p_note),reviewed_by=auth.uid(),reviewed_at=now() where id=p_response_id;
end
$$;
revoke all on function makgotla.review_succession_family_objection(uuid,text,text) from public, anon;
grant execute on function makgotla.review_succession_family_objection(uuid,text,text) to authenticated;

create or replace function makgotla.succession_family_readiness(p_appeal_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare a uuid; total_count integer; response_count integer; pending_count integer; rejected_count integer;
begin
 select authority_id into a from makgotla.succession_decision_appeals where id=p_appeal_id;
 if a is null or auth.uid() is null or not private.has_authority_admin_access(a) then raise exception 'Authority administrator required'; end if;
 select count(*) into total_count from makgotla.succession_family_participants where appeal_id=p_appeal_id and status='verified';
 select count(*) into response_count from makgotla.succession_family_participants p join makgotla.succession_family_responses r on r.participant_id=p.id where p.appeal_id=p_appeal_id and p.status='verified';
 select count(*) into pending_count from makgotla.succession_family_participants p join makgotla.succession_family_responses r on r.participant_id=p.id where p.appeal_id=p_appeal_id and p.status='verified' and r.response='objects' and r.review_status='pending';
 select count(*) into rejected_count from makgotla.succession_family_participants where appeal_id=p_appeal_id and status='rejected';
 return jsonb_build_object('appeal_id',p_appeal_id,'verified_family_members',total_count,'responses_received',response_count,'responses_outstanding',greatest(total_count-response_count,0),'unresolved_objections',pending_count,'rejected_nominations',rejected_count,'ready',total_count>0 and total_count=response_count and pending_count=0);
end
$$;
revoke all on function makgotla.succession_family_readiness(uuid) from public, anon;
grant execute on function makgotla.succession_family_readiness(uuid) to authenticated;

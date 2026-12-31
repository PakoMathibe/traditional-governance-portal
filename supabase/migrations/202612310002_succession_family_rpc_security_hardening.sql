-- Keep SECURITY DEFINER implementations outside the exposed API schema.
create or replace function private.my_succession_family_invitations()
returns table (participant_id uuid, appeal_id uuid, relationship text, nomination_status text, response text, statement text, evidence_reference text, review_status text, review_note text, submitted_at timestamptz)
language sql stable security definer set search_path=''
as $$
 select p.id,p.appeal_id,p.relationship,p.status,r.response,r.statement,r.evidence_reference,r.review_status,r.review_note,r.submitted_at
 from makgotla.succession_family_participants p
 join makgotla.person_account_links l on l.authority_id=p.authority_id and l.person_id=p.person_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified'
 left join makgotla.succession_family_responses r on r.participant_id=p.id
 where auth.uid() is not null and p.status='verified' order by p.nominated_at desc
$$;
create or replace function makgotla.my_succession_family_invitations()
returns table (participant_id uuid, appeal_id uuid, relationship text, nomination_status text, response text, statement text, evidence_reference text, review_status text, review_note text, submitted_at timestamptz)
language sql stable set search_path='' as $$ select * from private.my_succession_family_invitations(); $$;

create or replace function private.submit_succession_family_response(p_participant_id uuid,p_response text,p_statement text,p_evidence_reference text default null)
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
create or replace function makgotla.submit_succession_family_response(p_participant_id uuid,p_response text,p_statement text,p_evidence_reference text default null)
returns uuid language sql set search_path='' as $$ select private.submit_succession_family_response(p_participant_id,p_response,p_statement,p_evidence_reference); $$;

create or replace function private.review_succession_family_objection(p_response_id uuid,p_decision text,p_note text)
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
create or replace function makgotla.review_succession_family_objection(p_response_id uuid,p_decision text,p_note text)
returns void language sql set search_path='' as $$ select private.review_succession_family_objection(p_response_id,p_decision,p_note); $$;

create or replace function private.succession_family_readiness(p_appeal_id uuid)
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
create or replace function makgotla.succession_family_readiness(p_appeal_id uuid)
returns jsonb language sql stable set search_path='' as $$ select private.succession_family_readiness(p_appeal_id); $$;

grant usage on schema private to authenticated;
grant execute on function private.my_succession_family_invitations() to authenticated;
grant execute on function private.submit_succession_family_response(uuid,text,text,text) to authenticated;
grant execute on function private.review_succession_family_objection(uuid,text,text) to authenticated;
grant execute on function private.succession_family_readiness(uuid) to authenticated;
revoke all on function makgotla.my_succession_family_invitations() from public,anon;
revoke all on function makgotla.submit_succession_family_response(uuid,text,text,text) from public,anon;
revoke all on function makgotla.review_succession_family_objection(uuid,text,text) from public,anon;
revoke all on function makgotla.succession_family_readiness(uuid) from public,anon;
grant execute on function makgotla.my_succession_family_invitations() to authenticated;
grant execute on function makgotla.submit_succession_family_response(uuid,text,text,text) to authenticated;
grant execute on function makgotla.review_succession_family_objection(uuid,text,text) to authenticated;
grant execute on function makgotla.succession_family_readiness(uuid) to authenticated;
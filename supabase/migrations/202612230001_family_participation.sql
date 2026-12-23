-- Additive family participation migration; already applied to the project database.
begin;
create table makgotla.land_family_responses (
 id uuid primary key default gen_random_uuid(),
 participant_id uuid not null unique references makgotla.land_succession_participants(id),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 user_id uuid not null references auth.users(id),
 response text not null check(response in ('consents','objects','no_position','not_applicable')),
 statement text not null check(length(btrim(statement)) between 2 and 4000),
 submitted_at timestamptz not null default now()
);
alter table makgotla.land_family_responses enable row level security;
revoke all on makgotla.land_family_responses from anon,authenticated;
grant select on makgotla.land_family_responses to authenticated;
create policy family_responses_admin_read on makgotla.land_family_responses for select to authenticated using (private.has_authority_admin_access(authority_id));
CREATE FUNCTION private.family_participant_access(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select 1 from makgotla.land_succession_participants p
 join makgotla.person_account_links l on l.person_id=p.person_id and l.authority_id=p.authority_id
 join makgotla.people pe on pe.id=p.person_id and pe.authority_id=p.authority_id
 join makgotla.community_memberships m on m.person_id=p.person_id and m.authority_id=p.authority_id
 join makgotla.land_change_requests c on c.id=p.change_request_id and c.authority_id=p.authority_id
 where p.id=p_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified'
 and pe.person_status='active' and pe.date_of_birth <= (current_date - interval '18 years')::date
 and m.membership_status='active' and (m.starts_at is null or m.starts_at<=current_date)
 and (m.ends_at is null or m.ends_at>=current_date) and p.participation_status='invited'
 and c.change_type='succession' and c.request_status in ('submitted','under_review','awaiting_information','information_submitted'));
$function$
;

CREATE FUNCTION private.family_invitations()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'role',p.participant_role,'response',r.response,'statement',r.statement,'submitted_at',r.submitted_at,
 'hearings',coalesce((select jsonb_agg(jsonb_build_object('reference',h.hearing_reference,'scheduled_at',h.scheduled_at,'venue',h.venue,'status',h.hearing_status) order by h.scheduled_at)
 from makgotla.land_succession_hearings h where h.change_request_id=p.change_request_id and h.authority_id=p.authority_id),'[]'::jsonb)) order by p.invited_at desc),'[]'::jsonb)
 from makgotla.land_succession_participants p left join makgotla.land_family_responses r on r.participant_id=p.id
 where private.family_participant_access(p.id);
$function$
;

CREATE FUNCTION private.submit_family_response(p_id uuid, p_response text, p_statement text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not private.family_participant_access(p_id) then raise exception 'Invitation unavailable'; end if;
 if p_response not in ('consents','objects','no_position','not_applicable') or p_response is null or p_statement is null or length(btrim(p_statement)) not between 2 and 4000 then raise exception 'Invalid response'; end if;
 insert into makgotla.land_family_responses(participant_id,authority_id,user_id,response,statement)
 select id,authority_id,auth.uid(),p_response,btrim(p_statement) from makgotla.land_succession_participants where id=p_id;
 return true;
end; $function$
;

CREATE FUNCTION private.guard_family_objections()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.change_type='succession' and new.request_status='approved' and old.request_status is distinct from new.request_status
 and exists(select 1 from makgotla.land_family_responses r join makgotla.land_succession_participants p on p.id=r.participant_id
 where p.change_request_id=new.id and p.authority_id=new.authority_id and r.response='objects') then
 raise exception 'Succession approval blocked: a family objection requires resolution';
 end if;
 return new;
end; $function$
;

CREATE FUNCTION makgotla.family_invitations()
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select private.family_invitations(); $function$
;

CREATE FUNCTION makgotla.submit_family_response(p_id uuid, p_response text, p_statement text)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select private.submit_family_response(p_id,p_response,p_statement); $function$
;

revoke all on function private.family_participant_access(uuid),private.family_invitations(),private.submit_family_response(uuid,text,text),private.guard_family_objections(),makgotla.family_invitations(),makgotla.submit_family_response(uuid,text,text) from public,anon,authenticated;
grant execute on function private.family_invitations(),private.submit_family_response(uuid,text,text),makgotla.family_invitations(),makgotla.submit_family_response(uuid,text,text) to authenticated;
create trigger land_family_objection_guard before update on makgotla.land_change_requests for each row execute function private.guard_family_objections();
create trigger land_family_response_audit after insert on makgotla.land_family_responses for each row execute function private.audit_land_record_change();
commit;

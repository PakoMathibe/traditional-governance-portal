begin;
create or replace function private.guard_family_objections()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.change_type='succession' and new.request_status='approved'
 and old.request_status is distinct from new.request_status
 and exists (
  select 1 from makgotla.land_family_responses r
  join makgotla.land_succession_participants p on p.id=r.participant_id and p.authority_id=r.authority_id
  where p.change_request_id=new.id and p.authority_id=new.authority_id
  and r.response='objects' and
  (p.resolution_status not in ('resolved','withdrawn') or p.resolution_note is null or length(btrim(p.resolution_note))<2)
 ) then raise exception 'Succession approval blocked: a family objection requires documented resolution'; end if;
 return new;
end; $$;
commit;

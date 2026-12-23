begin;
create table makgotla.land_succession_evidence (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 change_request_id uuid not null references makgotla.land_change_requests(id),
 hearing_id uuid references makgotla.land_succession_hearings(id),
 participant_id uuid references makgotla.land_succession_participants(id),
 evidence_type text not null check(evidence_type in ('witness_statement','document_reference','oral_evidence','other')),
 evidence_reference text not null check(length(btrim(evidence_reference)) between 2 and 500),
 summary text not null check(length(btrim(summary)) between 2 and 4000),
 recorded_by uuid not null references auth.users(id),
 recorded_at timestamptz not null default now(),
 review_status text not null default 'pending' check(review_status in ('pending','verified','inconclusive','not_verified')),
 review_note text,
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 check ((review_status='pending' and review_note is null and reviewed_by is null and reviewed_at is null) or
 (review_status<>'pending' and length(btrim(review_note))>=2 and reviewed_by is not null and reviewed_at is not null))
);
create index on makgotla.land_succession_evidence(authority_id,change_request_id);
alter table makgotla.land_succession_evidence enable row level security;
revoke all on makgotla.land_succession_evidence from anon,authenticated;
grant select,insert,update on makgotla.land_succession_evidence to authenticated;
create policy evidence_read on makgotla.land_succession_evidence for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy evidence_insert on makgotla.land_succession_evidence for insert to authenticated with check(private.has_authority_admin_access(authority_id) and recorded_by=auth.uid());
create policy evidence_update on makgotla.land_succession_evidence for update to authenticated using(private.has_authority_admin_access(authority_id)) with check(private.has_authority_admin_access(authority_id));
create function private.validate_succession_evidence() returns trigger language plpgsql set search_path='' as $$
begin
 if not private.has_authority_admin_access(new.authority_id) then raise exception 'Authority administrator required'; end if;
 if tg_op='INSERT' then
  if new.recorded_by is distinct from auth.uid() or new.review_status<>'pending' then raise exception 'Invalid evidence recorder or initial status'; end if;
  if not exists(select 1 from makgotla.land_change_requests c where c.id=new.change_request_id and c.authority_id=new.authority_id and c.change_type='succession' and c.request_status in ('submitted','under_review','awaiting_information','information_submitted')) then raise exception 'Invalid succession case'; end if;
  if new.hearing_id is not null and not exists(select 1 from makgotla.land_succession_hearings h where h.id=new.hearing_id and h.authority_id=new.authority_id and h.change_request_id=new.change_request_id) then raise exception 'Invalid hearing'; end if;
  if new.participant_id is not null and not exists(select 1 from makgotla.land_succession_participants p where p.id=new.participant_id and p.authority_id=new.authority_id and p.change_request_id=new.change_request_id) then raise exception 'Invalid participant'; end if;
 else
  if (to_jsonb(new)-array['review_status','review_note','reviewed_by','reviewed_at']) is distinct from (to_jsonb(old)-array['review_status','review_note','reviewed_by','reviewed_at']) or old.review_status<>'pending' or new.review_status='pending' or new.reviewed_by is distinct from auth.uid() then raise exception 'Evidence and completed reviews are immutable'; end if;
 end if;
 return new;
end; $$;
revoke all on function private.validate_succession_evidence() from public;
create trigger validate_evidence before insert or update on makgotla.land_succession_evidence for each row execute function private.validate_succession_evidence();
create trigger audit_evidence after insert or update on makgotla.land_succession_evidence for each row execute function private.audit_land_succession_record();
commit;

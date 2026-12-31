create table if not exists private.appeal_case_reference_counters (
  authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
  reference_year integer not null,
  last_number bigint not null default 0 check (last_number >= 0),
  primary key (authority_id, reference_year)
);
revoke all on private.appeal_case_reference_counters from public, anon, authenticated;

alter table makgotla.succession_decision_appeals
  add column if not exists case_reference text;

with numbered as (
  select id, authority_id, extract(year from submitted_at)::integer as reference_year,
         row_number() over (
           partition by authority_id, extract(year from submitted_at)::integer
           order by submitted_at, id
         ) as sequence_number
  from makgotla.succession_decision_appeals
)
update makgotla.succession_decision_appeals a
set case_reference = 'APL-' || n.reference_year::text || '-' || lpad(n.sequence_number::text, 6, '0')
from numbered n
where a.id = n.id and a.case_reference is null;

insert into private.appeal_case_reference_counters(authority_id, reference_year, last_number)
select authority_id, extract(year from submitted_at)::integer, count(*)::bigint
from makgotla.succession_decision_appeals
group by authority_id, extract(year from submitted_at)::integer
on conflict (authority_id, reference_year)
do update set last_number = greatest(private.appeal_case_reference_counters.last_number, excluded.last_number);

alter table makgotla.succession_decision_appeals
  alter column case_reference set not null;

create unique index if not exists succession_decision_appeals_authority_case_reference_uidx
  on makgotla.succession_decision_appeals(authority_id, case_reference);

create or replace function private.assign_appeal_case_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year integer;
  v_number bigint;
begin
  if new.case_reference is not null and btrim(new.case_reference) <> '' then
    return new;
  end if;
  v_year := extract(year from coalesce(new.submitted_at, pg_catalog.now()))::integer;
  insert into private.appeal_case_reference_counters(authority_id, reference_year, last_number)
  values (new.authority_id, v_year, 1)
  on conflict (authority_id, reference_year)
  do update set last_number = private.appeal_case_reference_counters.last_number + 1
  returning last_number into v_number;
  new.case_reference := 'APL-' || v_year::text || '-' || pg_catalog.lpad(v_number::text, 6, '0');
  return new;
end;
$$;

drop trigger if exists succession_appeal_case_reference_before_insert on makgotla.succession_decision_appeals;
create trigger succession_appeal_case_reference_before_insert
before insert on makgotla.succession_decision_appeals
for each row execute function private.assign_appeal_case_reference();

revoke all on function private.assign_appeal_case_reference() from public, anon, authenticated;

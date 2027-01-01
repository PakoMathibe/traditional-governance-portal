-- S58 follow-up: scope supervisor lookups to direct reports and their authority's leave categories.
create policy workforce_employment_records_supervisor_select on makgotla.workforce_employment_records
for select to authenticated using (
 exists (select 1 from makgotla.person_account_links pal
  where pal.authority_id=workforce_employment_records.authority_id
   and pal.person_id=workforce_employment_records.reports_to_person_id
   and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')
);
create policy workforce_leave_types_supervisor_select on makgotla.workforce_leave_types
for select to authenticated using (
 exists (select 1 from makgotla.workforce_employment_records e
  join makgotla.person_account_links pal on pal.authority_id=e.authority_id and pal.person_id=e.reports_to_person_id
  where e.authority_id=workforce_leave_types.authority_id and e.employment_status='active'
   and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')
);

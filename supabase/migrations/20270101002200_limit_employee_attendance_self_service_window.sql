-- Keep employee-created attendance within the same rolling window as the self-service workflow.
drop policy workforce_attendance_records_employee_insert on makgotla.workforce_attendance_records;
create policy workforce_attendance_records_employee_insert on makgotla.workforce_attendance_records for insert to authenticated with check (
 recorded_by=(select auth.uid()) and attendance_date between current_date-7 and current_date and attendance_status in('present','late','remote','field_duty','training')
 and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and e.employment_status in('active','on_leave') and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
drop policy workforce_attendance_records_employee_update on makgotla.workforce_attendance_records;
create policy workforce_attendance_records_employee_update on makgotla.workforce_attendance_records for update to authenticated using (
 recorded_by=(select auth.uid()) and attendance_date between current_date-7 and current_date and attendance_status in('present','late','remote','field_duty','training')
 and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
) with check (
 recorded_by=(select auth.uid()) and attendance_date between current_date-7 and current_date and attendance_status in('present','late','remote','field_duty','training')
 and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);

-- S56: employee self-service, scoped to a verified self person-account link.
-- Employee operations remain SECURITY INVOKER and are constrained by RLS.
create policy workforce_employment_records_employee_select on makgotla.workforce_employment_records for select to authenticated using (
 exists(select 1 from makgotla.person_account_links pal where pal.authority_id=workforce_employment_records.authority_id and pal.person_id=workforce_employment_records.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')
);
create policy workforce_attendance_records_employee_select on makgotla.workforce_attendance_records for select to authenticated using (
 exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
create policy workforce_attendance_records_employee_insert on makgotla.workforce_attendance_records for insert to authenticated with check (
 recorded_by=(select auth.uid()) and attendance_status in('present','late','remote','field_duty','training') and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and e.employment_status in('active','on_leave') and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
create policy workforce_attendance_records_employee_update on makgotla.workforce_attendance_records for update to authenticated using (
 recorded_by=(select auth.uid()) and attendance_status in('present','late','remote','field_duty','training') and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
) with check (
 recorded_by=(select auth.uid()) and attendance_status in('present','late','remote','field_duty','training') and exists(select 1 from makgotla.workforce_employment_records e where e.id=workforce_attendance_records.employment_record_id and e.authority_id=workforce_attendance_records.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
create policy workforce_attendance_events_employee_select on makgotla.workforce_attendance_events for select to authenticated using (
 exists(select 1 from makgotla.workforce_attendance_records a where a.id=attendance_record_id and a.authority_id=workforce_attendance_events.authority_id and a.recorded_by=(select auth.uid()))
);
create policy workforce_attendance_events_employee_insert on makgotla.workforce_attendance_events for insert to authenticated with check (
 actor_user_id=(select auth.uid()) and exists(select 1 from makgotla.workforce_attendance_records a where a.id=attendance_record_id and a.authority_id=workforce_attendance_events.authority_id and a.recorded_by=(select auth.uid()))
);
create policy workforce_timesheet_periods_employee_select on makgotla.workforce_timesheet_periods for select to authenticated using (
 exists(select 1 from makgotla.workforce_employment_records e where e.id=employment_record_id and e.authority_id=workforce_timesheet_periods.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
create policy workforce_timesheet_periods_employee_insert on makgotla.workforce_timesheet_periods for insert to authenticated with check (
 created_by=(select auth.uid()) and period_status='draft' and exists(select 1 from makgotla.workforce_employment_records e where e.id=employment_record_id and e.authority_id=workforce_timesheet_periods.authority_id and e.employment_status in('active','on_leave') and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
);
create policy workforce_timesheet_periods_employee_update on makgotla.workforce_timesheet_periods for update to authenticated using (
 period_status in('draft','rejected') and exists(select 1 from makgotla.workforce_employment_records e where e.id=employment_record_id and e.authority_id=workforce_timesheet_periods.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified'))
) with check (
 (period_status in('draft','rejected') and exists(select 1 from makgotla.workforce_employment_records e where e.id=employment_record_id and e.authority_id=workforce_timesheet_periods.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')))
 or (period_status='submitted' and submitted_by=(select auth.uid()) and submitted_at is not null and decided_by is null and decided_at is null and exists(select 1 from makgotla.workforce_employment_records e where e.id=employment_record_id and e.authority_id=workforce_timesheet_periods.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')))
);
create policy workforce_timesheet_entries_employee_select on makgotla.workforce_timesheet_entries for select to authenticated using (
 exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_entries.authority_id and t.created_by=(select auth.uid()))
);
create policy workforce_timesheet_entries_employee_insert on makgotla.workforce_timesheet_entries for insert to authenticated with check (
 created_by=(select auth.uid()) and exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_entries.authority_id and t.created_by=(select auth.uid()) and t.period_status in('draft','rejected') and t.employment_record_id in(select e.id from makgotla.workforce_employment_records e where e.authority_id=workforce_timesheet_entries.authority_id and exists(select 1 from makgotla.person_account_links pal where pal.authority_id=e.authority_id and pal.person_id=e.person_id and pal.user_id=(select auth.uid()) and pal.link_type='self' and pal.verification_status='verified')))
);
create policy workforce_timesheet_entries_employee_update on makgotla.workforce_timesheet_entries for update to authenticated using (
 exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_entries.authority_id and t.created_by=(select auth.uid()) and t.period_status in('draft','rejected'))
) with check (
 exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_entries.authority_id and t.created_by=(select auth.uid()) and t.period_status in('draft','rejected'))
);
create policy workforce_timesheet_events_employee_select on makgotla.workforce_timesheet_events for select to authenticated using (
 exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_events.authority_id and t.created_by=(select auth.uid()))
);
create policy workforce_timesheet_events_employee_insert on makgotla.workforce_timesheet_events for insert to authenticated with check (
 actor_user_id=(select auth.uid()) and exists(select 1 from makgotla.workforce_timesheet_periods t where t.id=timesheet_period_id and t.authority_id=workforce_timesheet_events.authority_id and t.created_by=(select auth.uid()))
);
grant select,insert,update on makgotla.workforce_attendance_records,makgotla.workforce_timesheet_periods,makgotla.workforce_timesheet_entries to authenticated;
grant insert on makgotla.workforce_attendance_events,makgotla.workforce_timesheet_events to authenticated;
grant usage,select on sequence makgotla.workforce_attendance_events_id_seq,makgotla.workforce_timesheet_events_id_seq to authenticated;
create or replace function makgotla.employee_record_attendance(p_attendance_date date,p_attendance_status text,p_clock_in time,p_clock_out time,p_break_minutes integer,p_notes text,p_reason text) returns uuid language plpgsql security invoker set search_path=makgotla,pg_temp as $$
declare v_user uuid:=auth.uid();v_employee uuid;v_authority uuid;v_id uuid;v_event text;v_old makgotla.workforce_attendance_records%rowtype;
begin
if v_user is null then raise exception 'Sign in required';end if;
if p_attendance_date is null or p_attendance_date>current_date or p_attendance_date<current_date-7 or p_attendance_status not in('present','late','remote','field_duty','training') or p_break_minutes not between 0 and 600 or (p_clock_in is not null and p_clock_out is not null and p_clock_out<=p_clock_in) or (p_notes is not null and char_length(p_notes)>2000) or p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 then raise exception 'Invalid attendance entry';end if;
select e.id,e.authority_id into v_employee,v_authority from makgotla.workforce_employment_records e join makgotla.person_account_links pal on pal.person_id=e.person_id and pal.authority_id=e.authority_id where pal.user_id=v_user and pal.link_type='self' and pal.verification_status='verified' and e.employment_status in('active','on_leave') and e.start_date<=p_attendance_date and (e.end_date is null or e.end_date>=p_attendance_date) order by e.created_at desc limit 1;
if v_employee is null then raise exception 'No active employee record is linked to this account';end if;
select * into v_old from makgotla.workforce_attendance_records where employment_record_id=v_employee and attendance_date=p_attendance_date for update;
if found then
if v_old.recorded_by<>v_user then raise exception 'Attendance record was entered by an administrator; request a correction instead';end if;
update makgotla.workforce_attendance_records set attendance_status=p_attendance_status,clock_in=coalesce(p_clock_in,clock_in),clock_out=coalesce(p_clock_out,clock_out),break_minutes=p_break_minutes,notes=nullif(trim(p_notes),''),updated_at=now() where id=v_old.id returning id into v_id;v_event:='corrected';
else
insert into makgotla.workforce_attendance_records(authority_id,employment_record_id,attendance_date,attendance_status,clock_in,clock_out,break_minutes,notes,recorded_by) values(v_authority,v_employee,p_attendance_date,p_attendance_status,p_clock_in,p_clock_out,p_break_minutes,nullif(trim(p_notes),''),v_user) returning id into v_id;v_event:='recorded';
end if;
insert into makgotla.workforce_attendance_events(authority_id,attendance_record_id,event_type,change_payload,reason,actor_user_id) values(v_authority,v_id,v_event,jsonb_build_object('status',p_attendance_status,'clock_in',p_clock_in,'clock_out',p_clock_out,'break_minutes',p_break_minutes,'notes',nullif(trim(p_notes),'')),trim(p_reason),v_user);
return v_id;end;$$;
create or replace function makgotla.employee_create_timesheet_period(p_period_start date,p_period_end date,p_reason text) returns uuid language plpgsql security invoker set search_path=makgotla,pg_temp as $$
declare v_user uuid:=auth.uid();v_employee uuid;v_authority uuid;v_id uuid;
begin
if v_user is null then raise exception 'Sign in required';end if;
if p_period_start is null or p_period_end is null or p_period_end<p_period_start or p_period_end-p_period_start>92 or p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 then raise exception 'Invalid timesheet period';end if;
select e.id,e.authority_id into v_employee,v_authority from makgotla.workforce_employment_records e join makgotla.person_account_links pal on pal.person_id=e.person_id and pal.authority_id=e.authority_id where pal.user_id=v_user and pal.link_type='self' and pal.verification_status='verified' and e.employment_status in('active','on_leave') and e.start_date<=p_period_end and (e.end_date is null or e.end_date>=p_period_start) order by e.created_at desc limit 1;
if v_employee is null then raise exception 'No active employee record is linked to this account';end if;
insert into makgotla.workforce_timesheet_periods(authority_id,employment_record_id,period_start,period_end,created_by) values(v_authority,v_employee,p_period_start,p_period_end,v_user) returning id into v_id;
insert into makgotla.workforce_timesheet_events(authority_id,timesheet_period_id,event_type,reason,actor_user_id) values(v_authority,v_id,'created',trim(p_reason),v_user);return v_id;end;$$;
create or replace function makgotla.employee_save_timesheet_entry(p_period_id uuid,p_entry_id uuid,p_work_date date,p_regular_hours numeric,p_overtime_hours numeric,p_description text,p_location text,p_attendance_record_id uuid,p_reason text) returns uuid language plpgsql security invoker set search_path=makgotla,pg_temp as $$
declare v_user uuid:=auth.uid();v_period makgotla.workforce_timesheet_periods%rowtype;v_id uuid;v_event text;
begin
if v_user is null then raise exception 'Sign in required';end if;
select * into v_period from makgotla.workforce_timesheet_periods where id=p_period_id and created_by=v_user and period_status in('draft','rejected') for update;
if not found then raise exception 'Editable employee timesheet not found';end if;
if p_work_date<v_period.period_start or p_work_date>v_period.period_end or p_regular_hours is null or p_overtime_hours is null or p_regular_hours<0 or p_overtime_hours<0 or p_regular_hours+p_overtime_hours>24 or p_description is null or char_length(trim(p_description)) not between 3 and 1000 or p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 or (p_location is not null and char_length(p_location)>160) then raise exception 'Invalid timesheet entry';end if;
if p_attendance_record_id is not null and not exists(select 1 from makgotla.workforce_attendance_records where id=p_attendance_record_id and authority_id=v_period.authority_id and employment_record_id=v_period.employment_record_id and attendance_date=p_work_date) then raise exception 'Attendance record does not match employee and date';end if;
if p_entry_id is null then insert into makgotla.workforce_timesheet_entries(authority_id,timesheet_period_id,work_date,regular_hours,overtime_hours,work_description,work_location,attendance_record_id,created_by) values(v_period.authority_id,p_period_id,p_work_date,p_regular_hours,p_overtime_hours,trim(p_description),nullif(trim(p_location),''),p_attendance_record_id,v_user) returning id into v_id;v_event:='entry_added';
else update makgotla.workforce_timesheet_entries set work_date=p_work_date,regular_hours=p_regular_hours,overtime_hours=p_overtime_hours,work_description=trim(p_description),work_location=nullif(trim(p_location),''),attendance_record_id=p_attendance_record_id,updated_at=now() where id=p_entry_id and timesheet_period_id=p_period_id and created_by=v_user returning id into v_id;if v_id is null then raise exception 'Timesheet entry not found';end if;v_event:='entry_updated';end if;
insert into makgotla.workforce_timesheet_events(authority_id,timesheet_period_id,event_type,change_payload,reason,actor_user_id) values(v_period.authority_id,p_period_id,v_event,jsonb_build_object('entry_id',v_id,'work_date',p_work_date,'regular_hours',p_regular_hours,'overtime_hours',p_overtime_hours),trim(p_reason),v_user);return v_id;end;$$;
create or replace function makgotla.employee_submit_timesheet(p_period_id uuid,p_reason text) returns uuid language plpgsql security invoker set search_path=makgotla,pg_temp as $$
declare v_user uuid:=auth.uid();v_period makgotla.workforce_timesheet_periods%rowtype;v_id uuid;v_event text;
begin
if v_user is null or p_reason is null or char_length(trim(p_reason)) not between 3 and 1000 then raise exception 'Sign in and a submission reason are required';end if;
select * into v_period from makgotla.workforce_timesheet_periods where id=p_period_id and created_by=v_user and period_status in('draft','rejected') for update;
if not found or not exists(select 1 from makgotla.workforce_timesheet_entries where timesheet_period_id=p_period_id and authority_id=v_period.authority_id) then raise exception 'Editable timesheet with entries not found';end if;
v_event:=case when v_period.period_status='rejected' then 'resubmitted' else 'submitted' end;
update makgotla.workforce_timesheet_periods set period_status='submitted',submitted_by=v_user,submitted_at=now(),decided_by=null,decided_at=null,decision_reason=null where id=p_period_id returning id into v_id;
insert into makgotla.workforce_timesheet_events(authority_id,timesheet_period_id,event_type,reason,actor_user_id) values(v_period.authority_id,v_id,v_event,trim(p_reason),v_user);return v_id;end;$$;
revoke all on function makgotla.employee_record_attendance(date,text,time,time,integer,text,text) from public,anon;
revoke all on function makgotla.employee_create_timesheet_period(date,date,text) from public,anon;
revoke all on function makgotla.employee_save_timesheet_entry(uuid,uuid,date,numeric,numeric,text,text,uuid,text) from public,anon;
revoke all on function makgotla.employee_submit_timesheet(uuid,text) from public,anon;
grant execute on function makgotla.employee_record_attendance(date,text,time,time,integer,text,text) to authenticated;
grant execute on function makgotla.employee_create_timesheet_period(date,date,text) to authenticated;
grant execute on function makgotla.employee_save_timesheet_entry(uuid,uuid,date,numeric,numeric,text,text,uuid,text) to authenticated;
grant execute on function makgotla.employee_submit_timesheet(uuid,text) to authenticated;

create table makgotla.governance_workflow_notification_rules (
 id uuid primary key default gen_random_uuid(),authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 event_type text not null check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated')),
 is_enabled boolean not null default true,updated_at timestamptz not null default now(),updated_by uuid,unique(authority_id,event_type)
);
alter table makgotla.governance_workflow_notification_rules enable row level security;
create policy governance_workflow_notification_rules_admin_select on makgotla.governance_workflow_notification_rules for select to authenticated using(private.has_authority_admin_access(authority_id));
create policy governance_workflow_notification_rules_admin_insert on makgotla.governance_workflow_notification_rules for insert to authenticated with check(private.has_authority_admin_access(authority_id) and (updated_by is null or updated_by=(select auth.uid())));
create policy governance_workflow_notification_rules_admin_update on makgotla.governance_workflow_notification_rules for update to authenticated using(private.has_authority_admin_access(authority_id)) with check(private.has_authority_admin_access(authority_id) and (updated_by is null or updated_by=(select auth.uid())));
grant select,insert,update on makgotla.governance_workflow_notification_rules to authenticated;
create table makgotla.governance_workflow_notification_preferences (
 id uuid primary key default gen_random_uuid(),authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 person_id uuid not null references makgotla.people(id) on delete cascade,event_type text not null check(event_type in ('invited','status_changed','cancelled','rescheduled','assigned','progress_updated')),
 enabled boolean not null default true,updated_at timestamptz not null default now(),unique(authority_id,person_id,event_type)
);
create index governance_workflow_notification_preferences_person_idx on makgotla.governance_workflow_notification_preferences(authority_id,person_id);
alter table makgotla.governance_workflow_notification_preferences enable row level security;
create policy governance_workflow_notification_preferences_self_select on makgotla.governance_workflow_notification_preferences for select to authenticated using(private.is_verified_person(authority_id,person_id));
create policy governance_workflow_notification_preferences_self_insert on makgotla.governance_workflow_notification_preferences for insert to authenticated with check(private.is_verified_person(authority_id,person_id));
create policy governance_workflow_notification_preferences_self_update on makgotla.governance_workflow_notification_preferences for update to authenticated using(private.is_verified_person(authority_id,person_id)) with check(private.is_verified_person(authority_id,person_id));
grant select,insert,update on makgotla.governance_workflow_notification_preferences to authenticated;
create function private.apply_governance_workflow_notification_preferences() returns trigger language plpgsql security definer set search_path='' as $$
declare v_authority_enabled boolean;v_person_enabled boolean;
begin
 select r.is_enabled into v_authority_enabled from makgotla.governance_workflow_notification_rules r where r.authority_id=new.authority_id and r.event_type=new.event_type;
 if coalesce(v_authority_enabled,true)=false then return null; end if;
 select p.enabled into v_person_enabled from makgotla.governance_workflow_notification_preferences p where p.authority_id=new.authority_id and p.person_id=new.person_id and p.event_type=new.event_type;
 if coalesce(v_person_enabled,true)=false then return null; end if;
 return new;
end $$;
create trigger governance_workflow_notification_preferences_gate before insert on makgotla.governance_workflow_notifications for each row execute function private.apply_governance_workflow_notification_preferences();
revoke all on function private.apply_governance_workflow_notification_preferences() from public,anon,authenticated;

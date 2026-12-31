alter table makgotla.governance_meeting_minutes_versions drop constraint governance_meeting_minutes_versions_check;
alter table makgotla.governance_meeting_minutes_versions add constraint governance_meeting_minutes_versions_submitted_at_check
check ((version_status in ('submitted','approved','rejected')) = (submitted_at is not null));

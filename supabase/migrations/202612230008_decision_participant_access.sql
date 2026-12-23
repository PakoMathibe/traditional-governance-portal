create function makgotla.is_decision_participant(a uuid,h uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from makgotla.land_succession_hearing_participants p
 where p.authority_id=a and p.hearing_id=h and makgotla.is_notification_recipient(a,p.person_id))
$$;
revoke all on function makgotla.is_decision_participant(uuid,uuid) from public;
grant execute on function makgotla.is_decision_participant(uuid,uuid) to authenticated;
alter policy decision_participant_read on makgotla.succession_hearing_decisions
 using (status='published' and makgotla.is_decision_participant(authority_id,hearing_id));
create function makgotla.my_appeal_hearings()
returns table(appeal_id uuid,scheduled_at timestamptz,venue text,status text)
language sql stable security definer set search_path='' as $$
 select h.appeal_id,h.scheduled_at,h.venue,h.status from makgotla.succession_appeal_hearings h
 join makgotla.succession_decision_appeals a on a.id=h.appeal_id
 where makgotla.is_notification_recipient(a.authority_id,a.person_id)
$$;
revoke all on function makgotla.my_appeal_hearings() from public;
grant execute on function makgotla.my_appeal_hearings() to authenticated;
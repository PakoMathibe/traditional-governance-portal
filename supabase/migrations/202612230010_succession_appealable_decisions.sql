create function makgotla.my_appealable_decisions()
returns table(decision_id uuid,person_id uuid,hearing_reference text,published_at timestamptz)
language sql stable security definer set search_path='' as $$
 select distinct d.id,p.person_id,h.hearing_reference::text,d.published_at
 from makgotla.succession_hearing_decisions d
 join makgotla.land_succession_hearings h on h.id=d.hearing_id
 join makgotla.land_succession_hearing_participants p on p.hearing_id=d.hearing_id and p.authority_id=d.authority_id
 where d.status='published' and makgotla.is_notification_recipient(d.authority_id,p.person_id)
$$;
revoke all on function makgotla.my_appealable_decisions() from public;
grant execute on function makgotla.my_appealable_decisions() to authenticated;
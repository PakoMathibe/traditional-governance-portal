create function makgotla.my_meeting_invitations() returns table(id uuid,meeting_id uuid,title text,starts_at timestamptz,ends_at timestamptz,venue text,agenda text,meeting_status text,response text) language sql stable security definer set search_path='' as $$
 select i.id,m.id,m.title,m.starts_at,m.ends_at,m.venue,m.agenda,m.meeting_status,i.response
 from makgotla.meeting_invitations i join makgotla.governance_meetings m on m.id=i.meeting_id
 where private.is_verified_person(i.authority_id,i.person_id)
 order by m.starts_at desc
$$;
revoke all on function makgotla.my_meeting_invitations() from public;
grant execute on function makgotla.my_meeting_invitations() to authenticated;
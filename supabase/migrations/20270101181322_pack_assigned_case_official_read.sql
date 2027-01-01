create function makgotla.my_assigned_pack_escalation_case(p_publication uuid)
returns table(case_id uuid,publication_id uuid,meeting_title text,publication_number integer,status text,resolution text,updated_at timestamptz)
language sql stable security definer set search_path='' as $$
 select c.id,c.publication_id,p.meeting_title,p.publication_number,c.status,c.resolution,c.updated_at
 from makgotla.pack_escalation_cases c
 join makgotla.governance_meeting_pack_publications p on p.id=c.publication_id and p.authority_id=c.authority_id
 where c.publication_id=p_publication and c.assigned_user_id=auth.uid()
 and exists(select 1 from makgotla.authority_memberships m where m.authority_id=c.authority_id and m.user_id=auth.uid() and m.membership_status='active' and m.role_code in ('authority_admin','governance_official') and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 limit 1
$$;
create function makgotla.my_assigned_pack_escalation_case_events(p_case uuid)
returns table(id uuid,status text,note text,created_at timestamptz,actor_name text,assignee_name text)
language sql stable security definer set search_path='' as $$
 select e.id,e.status,e.note,e.created_at,
 coalesce(nullif(trim(actor.full_name),''),'Official'),
 coalesce(nullif(trim(assignee.full_name),''),'Former or unavailable official')
 from makgotla.pack_escalation_case_events e
 join makgotla.pack_escalation_cases c on c.id=e.case_id and c.authority_id=e.authority_id
 left join makgotla.user_profiles actor on actor.user_id=e.actor_id
 left join makgotla.user_profiles assignee on assignee.user_id=e.assigned_user_id
 where e.case_id=p_case and c.assigned_user_id=auth.uid()
 and exists(select 1 from makgotla.authority_memberships m where m.authority_id=c.authority_id and m.user_id=auth.uid() and m.membership_status='active' and m.role_code in ('authority_admin','governance_official') and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 order by e.created_at desc,e.id desc limit 100
$$;
revoke all on function makgotla.my_assigned_pack_escalation_case(uuid) from public,anon;
revoke all on function makgotla.my_assigned_pack_escalation_case_events(uuid) from public,anon;
grant execute on function makgotla.my_assigned_pack_escalation_case(uuid) to authenticated;
grant execute on function makgotla.my_assigned_pack_escalation_case_events(uuid) to authenticated;
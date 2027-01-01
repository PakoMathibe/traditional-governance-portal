create function makgotla.my_assigned_pack_escalation_case_by_id(p_case uuid)
returns table(case_id uuid,publication_id uuid,meeting_title text,publication_number integer,status text,resolution text,updated_at timestamptz)
language sql stable security definer set search_path='' as $$
 select c.id,c.publication_id,p.meeting_title,p.publication_number,c.status,c.resolution,c.updated_at
 from makgotla.pack_escalation_cases c
 join makgotla.governance_meeting_pack_publications p on p.id=c.publication_id and p.authority_id=c.authority_id
 where c.id=p_case and c.assigned_user_id=auth.uid()
 and exists(select 1 from makgotla.authority_memberships m where m.authority_id=c.authority_id and m.user_id=auth.uid() and m.membership_status='active' and m.role_code in ('authority_admin','governance_official') and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now()))
 limit 1
$$;
revoke all on function makgotla.my_assigned_pack_escalation_case_by_id(uuid) from public,anon;
grant execute on function makgotla.my_assigned_pack_escalation_case_by_id(uuid) to authenticated;
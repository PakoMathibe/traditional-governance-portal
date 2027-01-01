create function makgotla.pack_case_official_workload(p_authority uuid)
returns table(user_id uuid,display_name text,role_title text,open_cases bigint,in_progress_cases bigint)
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(private.has_authority_admin_access(p_authority),false) then raise exception 'Not authorised'; end if;
 return query
 with eligible as (
 select distinct on (m.user_id) m.user_id,m.role_title
 from makgotla.authority_memberships m
 where m.authority_id=p_authority and m.membership_status='active'
 and m.role_code in ('authority_admin','governance_official')
 and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
 order by m.user_id, (m.role_code='authority_admin') desc,m.id
 )
 select e.user_id,coalesce(nullif(trim(u.full_name),''),'Official '||left(e.user_id::text,8)),e.role_title,
 count(c.id) filter(where c.status='open'),count(c.id) filter(where c.status='in_progress')
 from eligible e left join makgotla.user_profiles u on u.user_id=e.user_id
 left join makgotla.pack_escalation_cases c on c.authority_id=p_authority and c.assigned_user_id=e.user_id
 group by e.user_id,u.full_name,e.role_title order by 2,e.user_id;
end $$;
revoke all on function makgotla.pack_case_official_workload(uuid) from public,anon;
grant execute on function makgotla.pack_case_official_workload(uuid) to authenticated;
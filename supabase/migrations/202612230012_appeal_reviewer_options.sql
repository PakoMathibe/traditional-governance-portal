create function makgotla.appeal_reviewer_options()
returns table(user_id uuid,role_title text)
language sql stable security definer set search_path='' as $$
 select distinct m.user_id,m.role_title from makgotla.authority_memberships m
 where private.has_authority_admin_access(m.authority_id) and m.role_code='authority_admin' and m.governance_unit_id is null
 and m.membership_status='active' and (m.starts_at is null or m.starts_at<=now()) and (m.ends_at is null or m.ends_at>now())
$$;
revoke all on function makgotla.appeal_reviewer_options() from public;
grant execute on function makgotla.appeal_reviewer_options() to authenticated;
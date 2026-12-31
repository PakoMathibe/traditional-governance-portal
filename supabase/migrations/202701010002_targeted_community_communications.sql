create table makgotla.community_unit_memberships (
 authority_id uuid not null references makgotla.traditional_authorities(id),
 unit_id uuid not null references makgotla.governance_units(id),
 person_id uuid not null references makgotla.people(id), primary key(unit_id,person_id)
);
alter table makgotla.community_unit_memberships enable row level security;
create policy unit_membership_admin on makgotla.community_unit_memberships to authenticated using (private.has_authority_admin_access(authority_id)) with check (private.has_authority_admin_access(authority_id) and exists(select 1 from makgotla.governance_units u where u.id=unit_id and u.authority_id=community_unit_memberships.authority_id) and exists(select 1 from makgotla.people p where p.id=person_id and p.authority_id=community_unit_memberships.authority_id));
grant select,insert,delete on makgotla.community_unit_memberships to authenticated;
alter table makgotla.community_announcements add column target_unit_id uuid references makgotla.governance_units(id);
create table makgotla.community_announcement_deliveries (
 announcement_id uuid not null references makgotla.community_announcements(id),
 user_id uuid not null references auth.users(id), read_at timestamptz, primary key(announcement_id,user_id)
);
alter table makgotla.community_announcement_deliveries enable row level security;
create policy delivery_own_read on makgotla.community_announcement_deliveries for select to authenticated using (user_id=auth.uid());
grant select on makgotla.community_announcement_deliveries to authenticated;
drop policy announcement_member_read on makgotla.community_announcements;
create policy announcement_member_read on makgotla.community_announcements for select to authenticated using (status='published' and exists(select 1 from makgotla.community_announcement_deliveries d where d.announcement_id=community_announcements.id and d.user_id=auth.uid()));
insert into makgotla.community_announcement_deliveries(announcement_id,user_id)
select distinct a.id,l.user_id from makgotla.community_announcements a join makgotla.person_account_links l on l.authority_id=a.authority_id where a.status='published' and a.target_unit_id is null and l.link_type='self' and l.verification_status='verified' on conflict do nothing;
revoke update on makgotla.community_announcements from authenticated;
grant update(title,body,kind,target_unit_id) on makgotla.community_announcements to authenticated;
create or replace function makgotla.publish_community_announcement(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare a makgotla.community_announcements;
begin
 select * into a from makgotla.community_announcements where id=p_id for update;
 if not found or not private.has_authority_admin_access(a.authority_id) or a.status <> 'draft' then raise exception 'Not permitted'; end if;
 if a.target_unit_id is not null and not exists(select 1 from makgotla.governance_units u where u.id=a.target_unit_id and u.authority_id=a.authority_id) then raise exception 'Invalid target'; end if;
 update makgotla.community_announcements set status='published',published_at=now(),updated_at=now() where id=p_id;
 insert into makgotla.community_announcement_deliveries(announcement_id,user_id)
 select distinct a.id,l.user_id from makgotla.person_account_links l
 where l.authority_id=a.authority_id and l.link_type='self' and l.verification_status='verified'
 and (a.target_unit_id is null or exists(select 1 from makgotla.community_unit_memberships m where m.unit_id=a.target_unit_id and m.person_id=l.person_id and m.authority_id=a.authority_id));
end $$;
revoke all on function makgotla.publish_community_announcement(uuid) from public;
grant execute on function makgotla.publish_community_announcement(uuid) to authenticated;
create or replace function makgotla.read_community_announcement(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update makgotla.community_announcement_deliveries d set read_at=coalesce(d.read_at,now()) where d.announcement_id=p_id and d.user_id=auth.uid() and exists(select 1 from makgotla.community_announcements a where a.id=p_id and a.status='published');
end $$;
revoke all on function makgotla.read_community_announcement(uuid) from public;
grant execute on function makgotla.read_community_announcement(uuid) to authenticated;
create or replace function makgotla.withdraw_community_announcement(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare a makgotla.community_announcements;
begin
 select * into a from makgotla.community_announcements where id=p_id for update;
 if not found or not private.has_authority_admin_access(a.authority_id) or a.status <> 'published' then raise exception 'Not permitted'; end if;
 update makgotla.community_announcements set status='withdrawn',withdrawn_at=now(),updated_at=now() where id=p_id;
end $$;
revoke all on function makgotla.withdraw_community_announcement(uuid) from public;
grant execute on function makgotla.withdraw_community_announcement(uuid) to authenticated;
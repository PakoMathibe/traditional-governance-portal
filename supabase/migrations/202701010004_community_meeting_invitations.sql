create table makgotla.meeting_invitations (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null,
 meeting_id uuid not null,
 body_id uuid not null,
 person_id uuid not null,
 response text not null default 'pending' check(response in ('pending','accepted','declined','tentative')),
 responded_at timestamptz,
 created_at timestamptz not null default now(),
 unique(meeting_id,person_id),
 foreign key(meeting_id,body_id,authority_id) references makgotla.governance_meetings(id,body_id,authority_id),
 foreign key(person_id,authority_id) references makgotla.people(id,authority_id)
);
alter table makgotla.meeting_invitations enable row level security;
grant select on makgotla.meeting_invitations to authenticated;
create policy meeting_invitation_admin on makgotla.meeting_invitations for select to authenticated using (private.has_authority_admin_access(authority_id));
create function private.is_verified_person(p_authority uuid,p_person uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from makgotla.person_account_links l where l.authority_id=p_authority and l.person_id=p_person and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified')
$$;
revoke all on function private.is_verified_person(uuid,uuid) from public;
grant execute on function private.is_verified_person(uuid,uuid) to authenticated;
create policy meeting_invitation_member on makgotla.meeting_invitations for select to authenticated using (private.is_verified_person(authority_id,person_id));
create function makgotla.invite_meeting_person(p_meeting uuid,p_person uuid) returns void language plpgsql security definer set search_path='' as $$
declare m makgotla.governance_meetings%rowtype;
begin
 select * into m from makgotla.governance_meetings where id=p_meeting for update;
 if not found or not private.has_authority_admin_access(m.authority_id) or m.meeting_status<>'scheduled' then raise exception 'Not permitted'; end if;
 insert into makgotla.meeting_invitations(authority_id,meeting_id,body_id,person_id) values(m.authority_id,m.id,m.body_id,p_person) on conflict(meeting_id,person_id) do nothing;
end $$;
create function makgotla.respond_meeting_invitation(p_id uuid,p_response text) returns void language plpgsql security definer set search_path='' as $$
declare i makgotla.meeting_invitations%rowtype;
begin
 select * into i from makgotla.meeting_invitations where id=p_id for update;
 if not found or not private.is_verified_person(i.authority_id,i.person_id) or p_response not in ('accepted','declined','tentative') or not exists(select 1 from makgotla.governance_meetings m where m.id=i.meeting_id and m.meeting_status='scheduled') then raise exception 'Not permitted'; end if;
 update makgotla.meeting_invitations set response=p_response,responded_at=now() where id=i.id;
end $$;
revoke all on function makgotla.invite_meeting_person(uuid,uuid),makgotla.respond_meeting_invitation(uuid,text) from public;
grant execute on function makgotla.invite_meeting_person(uuid,uuid),makgotla.respond_meeting_invitation(uuid,text) to authenticated;
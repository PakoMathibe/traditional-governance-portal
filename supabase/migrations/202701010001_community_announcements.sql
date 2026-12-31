create table makgotla.community_announcements (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 title text not null check (char_length(title) between 3 and 180),
 body text not null check (char_length(body) between 3 and 10000),
 kind text not null default 'announcement' check (kind in ('announcement','notice','newsletter')),
 status text not null default 'draft' check (status in ('draft','published','withdrawn')),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 published_at timestamptz, withdrawn_at timestamptz, updated_at timestamptz not null default now(),
 check ((status='draft' and published_at is null and withdrawn_at is null) or
 (status='published' and published_at is not null and withdrawn_at is null) or
 (status='withdrawn' and published_at is not null and withdrawn_at is not null))
);
create index community_announcements_authority_idx on makgotla.community_announcements(authority_id,status,published_at desc);
alter table makgotla.community_announcements enable row level security;
create policy announcement_admin_read on makgotla.community_announcements for select to authenticated using (private.has_authority_admin_access(authority_id));
create policy announcement_member_read on makgotla.community_announcements for select to authenticated using (status='published' and exists(select 1 from makgotla.person_account_links l where l.authority_id=community_announcements.authority_id and l.user_id=auth.uid() and l.link_type='self' and l.verification_status='verified'));
create policy announcement_admin_insert on makgotla.community_announcements for insert to authenticated with check (private.has_authority_admin_access(authority_id) and created_by=auth.uid() and status='draft');
create policy announcement_admin_update on makgotla.community_announcements for update to authenticated using (private.has_authority_admin_access(authority_id)) with check (private.has_authority_admin_access(authority_id));
grant select,insert,update on makgotla.community_announcements to authenticated;

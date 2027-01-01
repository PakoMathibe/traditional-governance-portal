create table if not exists makgotla.governance_meeting_agenda_items (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete restrict,
 meeting_id uuid not null references makgotla.governance_meetings(id) on delete restrict,
 item_number integer not null check(item_number between 1 and 500),
 title text not null check(char_length(btrim(title)) between 2 and 240),
 item_type text not null default 'discussion' check(item_type in ('opening','administrative','approval','discussion','presentation','report','other')),
 lead_name text check(lead_name is null or char_length(lead_name)<=180),
 allocated_minutes integer check(allocated_minutes is null or allocated_minutes between 1 and 600),
 item_status text not null default 'planned' check(item_status in ('planned','discussed','deferred','noted')),
 discussion_summary text check(discussion_summary is null or char_length(discussion_summary)<=8000),
 decision_text text check(decision_text is null or char_length(decision_text)<=8000),
 created_by uuid references auth.users(id) on delete set null,
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint governance_meeting_agenda_items_meeting_number_key unique(meeting_id,item_number),
 constraint governance_meeting_agenda_items_id_authority_meeting_key unique(id,authority_id,meeting_id)
);
create index if not exists governance_meeting_agenda_items_authority_meeting_order_idx
 on makgotla.governance_meeting_agenda_items(authority_id,meeting_id,item_number,created_at);
alter table makgotla.governance_meeting_agenda_items enable row level security;
create policy governance_meeting_agenda_items_admin_select
 on makgotla.governance_meeting_agenda_items for select to authenticated
 using(private.has_authority_admin_access(authority_id));
create policy governance_meeting_agenda_items_admin_insert
 on makgotla.governance_meeting_agenda_items for insert to authenticated
 with check(private.has_authority_admin_access(authority_id)
  and created_by=(select auth.uid())
  and item_status='planned'
  and exists(select 1 from makgotla.governance_meetings m
   where m.id=meeting_id and m.authority_id=authority_id and m.meeting_status='scheduled'));
create policy governance_meeting_agenda_items_admin_update
 on makgotla.governance_meeting_agenda_items for update to authenticated
 using(private.has_authority_admin_access(authority_id))
 with check(private.has_authority_admin_access(authority_id)
  and updated_by=(select auth.uid())
  and exists(select 1 from makgotla.governance_meetings m
   where m.id=meeting_id and m.authority_id=authority_id and m.meeting_status='held'));
grant select,insert,update on makgotla.governance_meeting_agenda_items to authenticated;

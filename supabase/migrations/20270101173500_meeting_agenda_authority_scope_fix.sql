drop policy if exists governance_meeting_agenda_items_admin_insert on makgotla.governance_meeting_agenda_items;
create policy governance_meeting_agenda_items_admin_insert
 on makgotla.governance_meeting_agenda_items for insert to authenticated
 with check(private.has_authority_admin_access(governance_meeting_agenda_items.authority_id)
  and created_by=(select auth.uid())
  and item_status='planned'
  and exists(select 1 from makgotla.governance_meetings m
   where m.id=governance_meeting_agenda_items.meeting_id
    and m.authority_id=governance_meeting_agenda_items.authority_id
    and m.meeting_status='scheduled'));
drop policy if exists governance_meeting_agenda_items_admin_update on makgotla.governance_meeting_agenda_items;
create policy governance_meeting_agenda_items_admin_update
 on makgotla.governance_meeting_agenda_items for update to authenticated
 using(private.has_authority_admin_access(governance_meeting_agenda_items.authority_id))
 with check(private.has_authority_admin_access(governance_meeting_agenda_items.authority_id)
  and updated_by=(select auth.uid())
  and exists(select 1 from makgotla.governance_meetings m
   where m.id=governance_meeting_agenda_items.meeting_id
    and m.authority_id=governance_meeting_agenda_items.authority_id
    and m.meeting_status='held'));

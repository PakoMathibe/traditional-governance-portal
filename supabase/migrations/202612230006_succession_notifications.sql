create table makgotla.succession_notifications (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id),
 person_id uuid not null references makgotla.people(id),
 hearing_id uuid references makgotla.land_succession_hearings(id),
 participant_id uuid references makgotla.land_succession_participants(id),
 event_type text not null check (event_type in ('hearing_invitation','hearing_outcome','issue_resolution')),
 message text not null, created_at timestamptz not null default now(), read_at timestamptz
);
create index succession_notifications_person_idx on makgotla.succession_notifications(person_id,created_at desc);
alter table makgotla.succession_notifications enable row level security;
create function makgotla.is_notification_recipient(a uuid,p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from makgotla.person_account_links l
 where l.authority_id=a and l.person_id=p and l.user_id=auth.uid()
 and l.link_type='self' and l.verification_status='verified')
$$;
revoke all on function makgotla.is_notification_recipient(uuid,uuid) from public;
grant execute on function makgotla.is_notification_recipient(uuid,uuid) to authenticated;
create policy notification_read on makgotla.succession_notifications for select to authenticated
 using (makgotla.is_notification_recipient(authority_id,person_id));
create policy notification_ack on makgotla.succession_notifications for update to authenticated
 using (makgotla.is_notification_recipient(authority_id,person_id))
 with check (makgotla.is_notification_recipient(authority_id,person_id));
grant select on makgotla.succession_notifications to authenticated;
grant update(read_at) on makgotla.succession_notifications to authenticated;
create function makgotla.notify_succession_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if tg_table_name='land_succession_hearing_participants' then
  if new.attendance_status='invited' and (tg_op='INSERT' or old.attendance_status is distinct from new.attendance_status) then
   insert into makgotla.succession_notifications(authority_id,person_id,hearing_id,event_type,message)
   select h.authority_id,new.person_id,h.id,'hearing_invitation',
    'You are invited to hearing '||h.hearing_reference||'. Scheduled: '||to_char(h.scheduled_at at time zone 'Africa/Johannesburg','YYYY-MM-DD HH24:MI')||' SAST. Venue: '||coalesce(h.venue,'to be confirmed')
   from makgotla.land_succession_hearings h where h.id=new.hearing_id and h.authority_id=new.authority_id
   and exists(select 1 from makgotla.land_succession_participants p where p.change_request_id=h.change_request_id and p.authority_id=h.authority_id and p.person_id=new.person_id);
  end if;
 elsif tg_table_name='land_succession_hearings' then
  if old.hearing_status is distinct from new.hearing_status and new.hearing_status in ('held','adjourned','cancelled') then
   insert into makgotla.succession_notifications(authority_id,person_id,hearing_id,event_type,message)
   select new.authority_id,p.person_id,new.id,'hearing_outcome','Hearing '||new.hearing_reference||' has been marked '||new.hearing_status||'. Contact the authority for the formal outcome.'
   from makgotla.land_succession_hearing_participants p where p.hearing_id=new.id and p.authority_id=new.authority_id;
  end if;
 elsif tg_table_name='land_succession_participants' then
  if old.resolution_status is distinct from new.resolution_status and new.resolution_status in ('resolved','withdrawn') then
   insert into makgotla.succession_notifications(authority_id,person_id,participant_id,event_type,message)
   values(new.authority_id,new.person_id,new.id,'issue_resolution','An issue in your succession case has been marked '||new.resolution_status||'. Contact the authority for details.');
  end if;
 end if;
 return new;
end $$;
revoke all on function makgotla.notify_succession_event() from public;
create trigger succession_invitation_notice after insert or update of attendance_status on makgotla.land_succession_hearing_participants for each row execute function makgotla.notify_succession_event();
create trigger succession_outcome_notice after update of hearing_status on makgotla.land_succession_hearings for each row execute function makgotla.notify_succession_event();
create trigger succession_resolution_notice after update of resolution_status on makgotla.land_succession_participants for each row execute function makgotla.notify_succession_event();
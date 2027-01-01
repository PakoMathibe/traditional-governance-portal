create table if not exists makgotla.official_notification_delivery_outbox (
 id uuid primary key default gen_random_uuid(),
 authority_id uuid not null references makgotla.traditional_authorities(id) on delete cascade,
 recipient_user_id uuid not null references auth.users(id) on delete cascade,
 source_key text not null check (source_key in ('case_assignment')),
 source_notification_id uuid not null,
 channel text not null check (channel in ('email','sms')),
 status text not null default 'pending' check (status in ('pending','processing','sent','failed','cancelled')),
 idempotency_key text not null unique,
 attempt_count integer not null default 0 check (attempt_count >= 0),
 max_attempts integer not null default 5 check (max_attempts between 1 and 20),
 next_attempt_at timestamptz not null default now(),
 locked_at timestamptz,
 lease_token uuid,
 provider_name text,
 provider_message_id text,
 last_error_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(authority_id,source_key,source_notification_id,channel),
 check ((status='processing' and lease_token is not null and locked_at is not null)
     or (status<>'processing' and lease_token is null and locked_at is null))
);
create index if not exists official_notification_delivery_due_idx
 on makgotla.official_notification_delivery_outbox(status,next_attempt_at,created_at)
 where status in ('pending','processing');
create index if not exists official_notification_delivery_recipient_idx
 on makgotla.official_notification_delivery_outbox(authority_id,recipient_user_id,created_at desc);

create table if not exists makgotla.official_notification_delivery_attempts (
 id uuid primary key default gen_random_uuid(),
 outbox_id uuid not null references makgotla.official_notification_delivery_outbox(id) on delete cascade,
 attempt_number integer not null check (attempt_number > 0),
 outcome text not null check (outcome in ('sent','retryable_failure','permanent_failure')),
 provider_name text,
 provider_message_id text,
 error_code text,
 duration_ms integer check (duration_ms is null or duration_ms >= 0),
 attempted_at timestamptz not null default now(),
 unique(outbox_id,attempt_number)
);

alter table makgotla.official_notification_delivery_outbox enable row level security;
alter table makgotla.official_notification_delivery_attempts enable row level security;
revoke all on makgotla.official_notification_delivery_outbox from public,anon,authenticated;
revoke all on makgotla.official_notification_delivery_attempts from public,anon,authenticated;
grant select,insert,update,delete on makgotla.official_notification_delivery_outbox to service_role;
grant select,insert,update,delete on makgotla.official_notification_delivery_attempts to service_role;

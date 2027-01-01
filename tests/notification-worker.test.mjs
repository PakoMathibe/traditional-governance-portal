import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { safeSecretMatch, parseBatchSize } from "../src/lib/notification-worker/worker-utils.mjs";

const route = await readFile(new URL("../src/app/api/internal/notification-worker/route.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20270101222000_notification_worker_operations.sql", import.meta.url), "utf8");
const controlRoute = await readFile(new URL("../src/app/api/internal/notification-worker/control/route.ts", import.meta.url), "utf8");
const schedule = await readFile(new URL("../.github/workflows/notification-worker.yml", import.meta.url), "utf8");
const previousMigration = await readFile(new URL("../supabase/migrations/20270101221000_official_notification_worker_dry_run.sql", import.meta.url), "utf8");

test("worker secret accepts an exact matching bearer token", () => assert.equal(safeSecretMatch("secret-value", "secret-value"), true));
test("worker secret rejects missing, empty, mismatched and different-length tokens", () => {
  assert.equal(safeSecretMatch(null, "secret-value"), false);
  assert.equal(safeSecretMatch("", "secret-value"), false);
  assert.equal(safeSecretMatch("wrong-value", "secret-value"), false);
  assert.equal(safeSecretMatch("short", "secret-value"), false);
  assert.equal(safeSecretMatch("secret-value", undefined), false);
});
test("worker batch defaults to ten when omitted", () => {
  assert.equal(parseBatchSize({}), 10);
  assert.equal(parseBatchSize(undefined), 10);
  assert.equal(parseBatchSize(null), 10);
});
test("worker accepts the lower and upper batch bounds", () => {
  assert.equal(parseBatchSize({ batch_size: 1 }), 1);
  assert.equal(parseBatchSize({ batch_size: 10 }), 10);
});
test("worker rejects invalid batch sizes", () => {
  for (const batch_size of [0, 11, -1, 1.5, "5", null, true]) assert.throws(() => parseBatchSize({ batch_size }), RangeError);
});
test("worker authenticates before constructing the privileged Supabase client", () => {
  assert.ok(route.indexOf("safeSecretMatch(") < route.indexOf("createAdminClient()"));
  assert.match(route, /NOTIFICATION_WORKER_SECRET/);
  assert.match(route, /NOTIFICATION_WORKER_MODE/);
  assert.match(route, /replace\(\/\^Bearer\\s\+\/i/);
});
test("worker remains dry-run only and never submits messages", () => {
  assert.match(route, /NOTIFICATION_WORKER_MODE.*dry_run/s);
  assert.match(route, /provider_submissions:\s*0/);
  assert.match(route, /messages_sent:\s*0/);
  assert.doesNotMatch(route, /sendEmail|sendSms|messages\.create|mail\.send/i);
  assert.match(previousMigration, /grant execute on function makgotla\.validate_official_notification_delivery/);
});
test("worker checks operational gate before claiming and records run completion", () => {
  assert.ok(route.indexOf("begin_official_notification_worker_run") < route.indexOf("claim_official_notification_deliveries"));
  assert.match(route, /finish_official_notification_worker_run/);
});
test("worker control endpoint requires the bearer secret and allowlists actions", () => {
  assert.match(controlRoute, /safeSecretMatch/);
  assert.match(controlRoute, /NOTIFICATION_WORKER_CONTROL_SECRET/);
  assert.match(controlRoute, /pause.*resume.*enable.*disable.*configure/);
});
test("scheduled invocation is limited to one non-overlapping 15-minute workflow", () => {
  assert.match(schedule, /cron: "\*\/15 \* \* \* \*"/);
  assert.match(schedule, /cancel-in-progress: false/);
  assert.match(schedule, /NOTIFICATION_WORKER_URL/);
  assert.match(schedule, /NOTIFICATION_WORKER_SECRET/);
  assert.match(schedule, /X-Notification-Trigger: scheduled/);
});
test("worker control defaults to disabled and paused with bounded limits", () => {
  assert.match(migration, /enabled boolean not null default false/);
  assert.match(migration, /paused boolean not null default true/);
  assert.match(migration, /batch_size integer not null default 10 check \(batch_size between 1 and 10\)/);
  assert.match(migration, /min_interval_seconds integer not null default 900/);
  assert.match(migration, /already_running/);
  assert.match(migration, /minimum_interval/);
});
test("worker operational RPCs are service-role-only and hardened", () => {
  for (const fn of ["begin_official_notification_worker_run", "finish_official_notification_worker_run", "get_official_notification_worker_status", "set_official_notification_worker_control"]) {
    const start = migration.indexOf("create or replace function makgotla." + fn);
    assert.notEqual(start, -1, fn + " definition exists");
    const section = migration.slice(start, migration.indexOf("$$;", start) + 3);
    assert.match(section, /security definer/);
    assert.match(section, /set search_path=''/);
    assert.match(migration, new RegExp("revoke all on function makgotla\\." + fn + "\\([^;]+ from public,anon,authenticated"));
    assert.match(migration, new RegExp("grant execute on function makgotla\\." + fn + "\\([^;]+ to service_role"));
  }
});
test("worker status and operational controls expose aggregate-only data", () => {
  assert.match(migration, /recent_runs/);
  assert.match(migration, /last_24_hours/);
  assert.doesNotMatch(migration, /destination|recipient_user_id|message_body/i);
  assert.match(controlRoute, /get_official_notification_worker_status/);
  assert.match(controlRoute, /set_official_notification_worker_control/);
});

test("platform notification worker dashboard is platform-appointment protected", async () => {
 const page=await readFile(new URL("../src/app/official/platform/notification-operations/page.tsx",import.meta.url),"utf8");
 const actions=await readFile(new URL("../src/app/official/platform/notification-operations/actions.ts",import.meta.url),"utf8");
 assert.match(page,/verifyOfficialAccess/);assert.match(page,/access.status!=="authorised_platform"/);
 assert.match(page,/get_official_notification_worker_status/);assert.match(page,/createAdminClient/);
 assert.match(actions,/verifyOfficialAccess/);assert.match(actions,/access.status!=="authorised_platform"/);
 assert.match(actions,/p_actor_user_id:access.user.id/);assert.match(actions,/p_actor_source:"platform_admin"/);
 assert.doesNotMatch(page+actions,/NOTIFICATION_WORKER_(?:SECRET|CONTROL_SECRET)/);
});
test("dashboard audit migration attributes actor and keeps RPC server-only", async () => {
 const sql=await readFile(new URL("../supabase/migrations/20270101223000_notification_worker_dashboard_audit.sql",import.meta.url),"utf8");
 assert.match(sql,/actor_user_id uuid references auth.users/);assert.match(sql,/actor_source text not null/);
 assert.match(sql,/control_history/);assert.match(sql,/p_actor_user_id uuid default null/);
 assert.match(sql,/p_actor_source text default 'platform_admin'/);
 assert.match(sql,/revoke all on function makgotla\.set_official_notification_worker_control/);
 assert.match(sql,/grant execute on function makgotla\.set_official_notification_worker_control/);
});


test("worker HTTP surface is POST-only, non-cacheable and does not reveal worker internals", () => {
  assert.match(route, /export async function GET\(\)[\s\S]*?405/);
  assert.match(route, /Cache-Control.*no-store/);
  assert.match(route, /Pragma.*no-cache/);
  assert.match(route, /return response\(\{ error: "Unauthorized" \}, 401\)/);
  assert.match(route, /NOTIFICATION_WORKER_MODE/);
});

test("database start gate serialises concurrent runs and enforces cooldown", () => {
  const start = migration.indexOf("create or replace function makgotla.begin_official_notification_worker_run");
  const end = migration.indexOf("$$;", start) + 3;
  const fn = migration.slice(start, end);
  assert.match(fn, /for update/i);
  assert.match(fn, /active_run_lease_until > now\(\)/);
  assert.match(fn, /already_running/);
  assert.match(fn, /minimum_interval/);
  assert.match(fn, /last_started_at > now\(\) - make_interval/);
  assert.match(fn, /active_run_lease_until=now\(\)\+interval '2 minutes'/);
});

test("worker run finalisation is idempotent and never records delivery", () => {
  const start = migration.indexOf("create or replace function makgotla.finish_official_notification_worker_run");
  const end = migration.indexOf("$$;", start) + 3;
  const fn = migration.slice(start, end);
  assert.match(fn, /where id=p_run_id and status='running'/);
  assert.match(fn, /return v_updated=1/);
  assert.match(fn, /provider_submission_count=0,messages_sent_count=0/);
  assert.match(fn, /active_run_id=p_run_id/);
});

test("worker schedule fails closed when repository secrets are absent", () => {
  assert.match(schedule, /if \[\[ -z "\$WORKER_URL" \|\| -z "\$WORKER_SECRET" \]\]/);
  assert.match(schedule, /Worker schedule is dormant/);
  assert.match(schedule, /exit 0/);
  assert.match(schedule, /--fail-with-body/);
  assert.match(schedule, /timeout-minutes: 2/);
});

test("worker control audit cannot attribute a machine action to a human", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20270101223000_notification_worker_dashboard_audit.sql", import.meta.url), "utf8");
  assert.match(sql, /platform administrator identity is required/i);
  assert.match(sql, /secret-controlled actions cannot impersonate a user/i);
  assert.match(sql, /actor_source in \('platform_admin','worker_secret'\)/);
  assert.match(sql, /previous_settings,new_settings,actor_user_id,actor_source/);
});

test("platform controls require the platform appointment before privileged database access", async () => {
  const actions = await readFile(new URL("../src/app/official/platform/notification-operations/actions.ts", import.meta.url), "utf8");
  assert.ok(actions.indexOf("verifyOfficialAccess()") < actions.indexOf("createAdminClient()"));
  assert.match(actions, /access.status!=="authorised_platform"/);
  assert.match(actions, /p_actor_user_id:access.user.id/);
  assert.match(actions, /revalidatePath\(PAGE\)/);
});


test("trigger-only SECURITY DEFINER functions are not exposed as client RPCs", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20270101224000_revoke_trigger_function_client_execute.sql", import.meta.url), "utf8");
  for (const fn of ["guard_appeal_adjudication_conflicts", "notify_succession_event", "require_appeal_hearing_review"]) {
    assert.ok(sql.includes("revoke all on function makgotla." + fn + "() from public, anon, authenticated;"), fn + " client execution is revoked");
  }
  assert.match(sql, /does not disable trigger execution/i);
});

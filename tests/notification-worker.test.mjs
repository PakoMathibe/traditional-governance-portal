import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { safeSecretMatch, parseBatchSize } from "../src/lib/notification-worker/worker-utils.mjs";

const route = await readFile(new URL("../src/app/api/internal/notification-worker/route.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20270101221000_official_notification_worker_dry_run.sql", import.meta.url), "utf8");

test("worker secret accepts an exact matching bearer token", () => {
  assert.equal(safeSecretMatch("secret-value", "secret-value"), true);
});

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
  for (const batch_size of [0, 11, -1, 1.5, "5", null, true]) {
    assert.throws(() => parseBatchSize({ batch_size }), RangeError);
  }
});

test("worker authenticates before constructing the privileged Supabase client", () => {
  assert.ok(route.indexOf("safeSecretMatch(") < route.indexOf("createAdminClient()"));
  assert.match(route, /NOTIFICATION_WORKER_SECRET/);
  assert.match(route, /NOTIFICATION_WORKER_MODE/);
});

test("worker remains dry-run only and never submits messages", () => {
  assert.match(route, /NOTIFICATION_WORKER_MODE.*dry_run/s);
  assert.match(route, /provider_submissions:\s*0/);
  assert.match(route, /messages_sent:\s*0/);
  assert.doesNotMatch(route, /sendEmail|sendSms|messages\.create|mail\.send/i);
});

test("worker defers failed final checks to lease recovery rather than bypassing them", () => {
  assert.match(route, /validate_official_notification_delivery/);
  assert.match(route, /deferred_for_lease_recovery/);
  assert.match(route, /Leave the lease intact/);
});

test("database worker functions are service-role-only and hardened", () => {
  for (const functionName of ["validate_official_notification_delivery", "finish_official_notification_dry_run"]) {
    const start = migration.indexOf("create or replace function makgotla." + functionName);
    assert.notEqual(start, -1, functionName + " definition exists");
    const section = migration.slice(start, migration.indexOf("$$;", start) + 3);
    assert.match(section, /security definer/);
    assert.match(section, /set search_path=''/);
    assert.match(migration, new RegExp("revoke all on function makgotla\\." + functionName + "\\([^;]+ from public,anon,authenticated"));
    assert.match(migration, new RegExp("grant execute on function makgotla\\." + functionName + "\\([^;]+ to service_role"));
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const actions = await readFile(new URL("../src/app/official/appointments/actions.ts", import.meta.url), "utf8");
const page = await readFile(new URL("../src/app/official/appointments/page.tsx", import.meta.url), "utf8");

test("appointment review requires an authorised authority administrator", () => {
  assert.match(actions, /async function admin\(\)/);
  assert.match(actions, /a\.membership\.role_code!==\"authority_admin\"/);
});

test("appointment decisions validate their permitted source states", () => {
  assert.match(actions, /appointment\.appointment_status!==\"pending\"/);
  assert.match(actions, /!\[\"pending\",\"active\"\]\.includes\(appointment\.appointment_status\)/);
  assert.match(actions, /appointment\.appointment_status!==\"active\"/);
});

test("appointment review update is authority-scoped and compare-and-set guarded", () => {
  const update = actions.slice(actions.indexOf("const {data:updated,error}="));
  assert.match(update, /\.eq\(\"authority_id\",a\.membership\.authority_id\)/);
  assert.match(update, /\.eq\(\"appointment_status\",appointment\.appointment_status\)/);
  assert.match(update, /\.select\(\"id\"\)\.maybeSingle\(\)/);
  assert.ok(update.indexOf("if(!updated)fail(\"stale-review\")") < update.indexOf("redirect("));
});

test("the register presents a clear stale-decision message", () => {
  assert.match(page, /stale-review/);
  assert.match(page, /Appointment register/);
  assert.match(page, /Decision reason \*/);
});

test("appointment review records the actor, action, timestamp and reason", () => {
  assert.ok(actions.includes('const decisionNote="["+action+" by "+a.user.id+" at "+new Date().toISOString()+"] "+reason;'));
  assert.ok(actions.includes("update.notes=[appointment.notes,decisionNote]"));
});

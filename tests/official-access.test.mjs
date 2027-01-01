import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const actions=await readFile(new URL("../src/app/official/access/actions.ts",import.meta.url),"utf8");
const page=await readFile(new URL("../src/app/official/access/page.tsx",import.meta.url),"utf8");
const migration=await readFile(new URL("../supabase/migrations/20270101242000_authority_membership_admin_audit.sql",import.meta.url),"utf8");
const dashboard=await readFile(new URL("../src/app/official/page.tsx",import.meta.url),"utf8");

test("official access management is authority-administrator-only",()=>{
 assert.match(actions,/role_code!==\"authority_admin\"/);
 assert.match(page,/role_code!==\"authority_admin\"/);
});

test("new official access is granted only to an existing username account with verified email",()=>{
 assert.match(actions,/from\(\"user_profiles\"\)/);
 assert.match(actions,/getUserById\(profile!\.user_id\)/);
 assert.match(actions,/email_confirmed_at/);
 assert.match(actions,/membership_status:\"active\"/);
});

test("only the two currently supported official roles are assignable with valid scope",()=>{
 assert.match(actions,/\[\"authority_admin\",\"governance_official\"\]/);
 assert.match(actions,/roleCode===\"authority_admin\"/);
 assert.match(actions,/roleCode!==\"governance_official\"/);
 assert.match(actions,/parent|invalid-scope/);
});

test("membership updates are authority-scoped and compare-and-set guarded",()=>{
 assert.match(actions,/\.eq\(\"authority_id\",access\.membership\.authority_id\)/);
 assert.match(actions,/\.eq\(\"membership_status\",expectedStatus\)/);
 assert.match(actions,/\.eq\(\"role_code\",expectedRole\)/);
 assert.match(actions,/stale-membership/);
});

test("self lockout and removal of the last active authority administrator are blocked",()=>{
 assert.match(actions,/self-lockout/);
 assert.match(actions,/last-authority-admin/);
 assert.match(actions,/current!\.user_id===access\.user\.id/);
 assert.match(actions,/nextStartDate>now/);
 assert.match(actions,/nextEndDate!==null&&nextEndDate<=now/);
 assert.match(actions,/requiresAdminCoverage/);
 assert.match(actions,/coverageUntil/);
});

test("authority membership changes are audited and deletion is prevented",()=>{
 assert.match(migration,/after insert or update on makgotla\.authority_memberships/i);
 assert.match(migration,/insert into makgotla\.audit_events/i);
 assert.match(migration,/before delete on makgotla\.authority_memberships/i);
 assert.match(migration,/revoke all on function private\.audit_authority_membership_change\(\) from public, anon, authenticated/i);
});

test("legacy role codes remain visible but cannot be silently changed",()=>{
 assert.match(page,/This legacy role is not recognised/);
});

test("authority admins can discover the official access workspace",()=>{
 assert.match(dashboard,/name: "Official access".*href: "\/official\/access"/);
});

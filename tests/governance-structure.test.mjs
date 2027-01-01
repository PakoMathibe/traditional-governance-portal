import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const actions=await readFile(new URL("../src/app/official/structure/actions.ts",import.meta.url),"utf8");
const page=await readFile(new URL("../src/app/official/structure/page.tsx",import.meta.url),"utf8");
const migration=await readFile(new URL("../supabase/migrations/20270101241000_governance_structure_admin_audit.sql",import.meta.url),"utf8");
const dashboard=await readFile(new URL("../src/app/official/page.tsx",import.meta.url),"utf8");

test("governance structure is restricted to authority administrators",()=>{
 assert.match(actions,/role_code!==\"authority_admin\"/);
 assert.match(page,/role_code!==\"authority_admin\"/);
});

test("unit type and unit mutations always carry the current authority scope",()=>{
 assert.match(actions,/authority_id:access\.membership\.authority_id/);
 assert.match(actions,/\.eq\(\"authority_id\",access\.membership\.authority_id\)/);
});

test("unit creation requires an active local type and a valid parent that allows children",()=>{
 assert.match(actions,/!type\|\|!type\.is_active/);
 assert.match(actions,/parent\.status!==\"active\"/);
 assert.ok(actions.includes("!parentType||!parentType.is_active||!parentType.allows_children"));
});

test("unit closure is blocked while active children or active officials remain",()=>{
 assert.match(actions,/unit-has-active-children/);
 assert.match(actions,/unit-has-active-officials/);
 assert.match(actions,/membership_status\",\"active\"/);
});

test("unit reactivation requires an active parent whose type allows children",()=>{
 assert.ok(actions.includes("status===\"active\"&&current!.parent_unit_id"));
 assert.match(actions,/parentType\.allows_children/);
});

test("unit updates use expected status to prevent stale overwrites",()=>{
 assert.match(actions,/\.eq\(\"status\",expectedStatus\)/);
 assert.match(actions,/if\(!updated\)fail\(\"stale-unit\"\)/);
});

test("governance structures are audit logged and deletion is prevented",()=>{
 assert.match(migration,/after insert or update on makgotla\.governance_units/i);
 assert.match(migration,/after insert or update on makgotla\.governance_unit_types/i);
 assert.match(migration,/insert into makgotla\.audit_events/i);
 assert.match(migration,/before delete on makgotla\.governance_units/i);
 assert.match(migration,/before delete on makgotla\.governance_unit_types/i);
 assert.match(migration,/revoke all on function private\.audit_governance_structure_change\(\) from public, anon, authenticated/i);
});

test("authority administrators can discover the governance structure workspace",()=>{
 assert.match(dashboard,/name: "Governance structure".*href: "\/official\/structure"/);
});

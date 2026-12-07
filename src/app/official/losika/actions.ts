"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type MembershipAction = "verify" | "dispute" | "end";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(status: string): never {
  redirect(`/official/losika?status=${status}`);
}

async function requireAuthorityAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function createLosikaGroup(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const groupCode = String(formData.get("groupCode") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (name.length < 2 || name.length > 160 || groupCode.length > 64 || description.length > 2000) {
    fail("invalid-group");
  }

  const supabase = await createClient();
  const { error } = await supabase.schema("makgotla").from("losika_groups").insert({
    authority_id: access.membership.authority_id,
    name,
    group_code: groupCode || null,
    description: description || null,
    group_status: "active",
    created_by: access.user.id,
  });

  if (error) {
    console.error("Losika group creation failed.", error.code);
    if (error.code === "23505") fail("duplicate-code");
    fail("unavailable");
  }
  redirect("/official/losika?status=group-created");
}

export async function addLosikaMember(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const groupId = String(formData.get("groupId") ?? "");
  const personId = String(formData.get("personId") ?? "");
  const affiliationType = String(formData.get("affiliationType") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();

  if (!uuidPattern.test(groupId) || !uuidPattern.test(personId) ||
      affiliationType.length > 120 || (startsAt && !validDate(startsAt))) {
    fail("invalid-membership");
  }

  const supabase = await createClient();
  const [{ data: group, error: groupError }, { data: person, error: personError }] = await Promise.all([
    supabase.schema("makgotla").from("losika_groups").select("id,group_status")
      .eq("id", groupId).eq("authority_id", access.membership.authority_id).maybeSingle(),
    supabase.schema("makgotla").from("people").select("id,person_status")
      .eq("id", personId).eq("authority_id", access.membership.authority_id).maybeSingle(),
  ]);

  if (groupError || personError) fail("unavailable");
  if (!group || group.group_status !== "active" || !person ||
      !["active", "deceased"].includes(person.person_status)) fail("invalid-membership");

  const { error } = await supabase.schema("makgotla").from("person_losika_memberships").insert({
    authority_id: access.membership.authority_id,
    losika_group_id: groupId,
    person_id: personId,
    affiliation_type: affiliationType || null,
    membership_status: "active",
    starts_at: startsAt || new Date().toISOString().slice(0, 10),
    verified_by: null,
    verified_at: null,
  });

  if (error) {
    console.error("Losika affiliation creation failed.", error.code);
    if (error.code === "23505") fail("already-affiliated");
    fail("unavailable");
  }
  redirect("/official/losika?status=affiliation-added");
}

export async function reviewLosikaMembership(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const membershipId = String(formData.get("membershipId") ?? "");
  const action = String(formData.get("reviewAction") ?? "") as MembershipAction;
  if (!uuidPattern.test(membershipId) || !["verify", "dispute", "end"].includes(action)) {
    fail("invalid-review");
  }

  const supabase = await createClient();
  const { data: membership, error: lookupError } = await supabase
    .schema("makgotla").from("person_losika_memberships")
    .select("id,membership_status,verified_at")
    .eq("id", membershipId)
    .eq("authority_id", access.membership.authority_id)
    .maybeSingle();

  if (lookupError) fail("unavailable");
  if (!membership) fail("not-found");
  if (membership.membership_status === "ended") fail("already-ended");

  let update: Record<string, string | null> = {};
  if (action === "verify") {
    if (membership.membership_status !== "active") fail("invalid-state");
    if (membership.verified_at) fail("already-verified");
    update = { verified_by: access.user.id, verified_at: new Date().toISOString() };
  } else if (action === "dispute") {
    update = { membership_status: "disputed", verified_by: null, verified_at: null };
  } else {
    update = {
      membership_status: "ended",
      ends_at: new Date().toISOString().slice(0, 10),
    };
  }

  const { error } = await supabase.schema("makgotla").from("person_losika_memberships")
    .update(update).eq("id", membershipId)
    .eq("authority_id", access.membership.authority_id);

  if (error) {
    console.error("Losika affiliation review failed.", error.code);
    fail("unavailable");
  }
  redirect(`/official/losika?status=${action === "verify" ? "affiliation-verified" : action === "dispute" ? "affiliation-disputed" : "affiliation-ended"}`);
}

export async function updateLosikaGroupStatus(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const groupId = String(formData.get("groupId") ?? "");
  const groupStatus = String(formData.get("groupStatus") ?? "");
  if (!uuidPattern.test(groupId) || !["active", "inactive", "archived"].includes(groupStatus)) {
    fail("invalid-group-status");
  }

  const supabase = await createClient();
  const { data: group, error: lookupError } = await supabase.schema("makgotla")
    .from("losika_groups").select("id,group_status")
    .eq("id", groupId).eq("authority_id", access.membership.authority_id).maybeSingle();

  if (lookupError) fail("unavailable");
  if (!group) fail("not-found");
  if (group.group_status === "archived" && groupStatus !== "archived") fail("archived-group");
  if (group.group_status === groupStatus) fail("unchanged");

  const { error } = await supabase.schema("makgotla").from("losika_groups")
    .update({ group_status: groupStatus, updated_at: new Date().toISOString() })
    .eq("id", groupId).eq("authority_id", access.membership.authority_id);

  if (error) {
    console.error("Losika group status update failed.", error.code);
    fail("unavailable");
  }
  redirect("/official/losika?status=group-updated");
}

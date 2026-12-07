"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type ReviewAction = "verify" | "dispute" | "end";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(status: string): never {
  redirect(`/official/losika/governance?status=${status}`);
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
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function createLosikaBranch(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const groupId = String(formData.get("groupId") ?? "");
  const parentBranchId = String(formData.get("parentBranchId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const branchType = String(formData.get("branchType") ?? "").trim();
  const branchCode = String(formData.get("branchCode") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!uuidPattern.test(groupId) || (parentBranchId && !uuidPattern.test(parentBranchId)) ||
      name.length < 2 || name.length > 160 || branchType.length < 2 || branchType.length > 80 ||
      branchCode.length > 64 || description.length > 2000) fail("invalid-branch");

  const supabase = await createClient();
  const { data: group, error: groupError } = await supabase.schema("makgotla").from("losika_groups")
    .select("id,group_status").eq("id", groupId).eq("authority_id", access.membership.authority_id).maybeSingle();
  if (groupError) fail("unavailable");
  if (!group || group.group_status !== "active") fail("invalid-group");

  if (parentBranchId) {
    const { data: parent, error } = await supabase.schema("makgotla").from("losika_branches")
      .select("id,branch_status").eq("id", parentBranchId).eq("losika_group_id", groupId)
      .eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!parent || parent.branch_status !== "active") fail("invalid-parent");
  }

  const { error } = await supabase.schema("makgotla").from("losika_branches").insert({
    authority_id: access.membership.authority_id,
    losika_group_id: groupId,
    parent_branch_id: parentBranchId || null,
    branch_type: branchType,
    name,
    branch_code: branchCode || null,
    description: description || null,
    branch_status: "active",
    created_by: access.user.id,
  });
  if (error) {
    console.error("Losika branch creation failed.", error.code);
    fail(error.code === "23505" ? "duplicate-branch-code" : "unavailable");
  }
  redirect("/official/losika/governance?status=branch-created");
}

export async function updateLosikaBranchStatus(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const branchId = String(formData.get("branchId") ?? "");
  const status = String(formData.get("branchStatus") ?? "");
  if (!uuidPattern.test(branchId) || !["active", "inactive", "archived"].includes(status)) fail("invalid-branch-status");

  const supabase = await createClient();
  const { data: branch, error: lookupError } = await supabase.schema("makgotla").from("losika_branches")
    .select("id,branch_status").eq("id", branchId).eq("authority_id", access.membership.authority_id).maybeSingle();
  if (lookupError) fail("unavailable");
  if (!branch) fail("not-found");
  if (branch.branch_status === "archived" && status !== "archived") fail("archived-branch");
  if (branch.branch_status === status) fail("unchanged");

  const { error } = await supabase.schema("makgotla").from("losika_branches")
    .update({ branch_status: status, updated_at: new Date().toISOString() })
    .eq("id", branchId).eq("authority_id", access.membership.authority_id);
  if (error) fail("unavailable");
  redirect("/official/losika/governance?status=branch-updated");
}

export async function createLosikaLeadershipAppointment(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const groupId = String(formData.get("groupId") ?? "");
  const membershipId = String(formData.get("membershipId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const succeedsAppointmentId = String(formData.get("succeedsAppointmentId") ?? "");
  const roleTitle = String(formData.get("roleTitle") ?? "").trim();
  const basis = String(formData.get("appointmentBasis") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!uuidPattern.test(groupId) || !uuidPattern.test(membershipId) ||
      (branchId && !uuidPattern.test(branchId)) || (succeedsAppointmentId && !uuidPattern.test(succeedsAppointmentId)) || roleTitle.length < 2 || roleTitle.length > 120 ||
      basis.length > 500 || notes.length > 2000 || (startsAt && !validDate(startsAt))) fail("invalid-appointment");

  const supabase = await createClient();
  const { data: membership, error: membershipError } = await supabase.schema("makgotla")
    .from("person_losika_memberships")
    .select("id,losika_group_id,membership_status,verified_at")
    .eq("id", membershipId).eq("authority_id", access.membership.authority_id).maybeSingle();

  if (membershipError) fail("unavailable");
  if (!membership || membership.losika_group_id !== groupId ||
      membership.membership_status !== "active" || !membership.verified_at) fail("unverified-affiliation");

  if (branchId) {
    const { data: branch, error } = await supabase.schema("makgotla").from("losika_branches")
      .select("id,branch_status").eq("id", branchId).eq("losika_group_id", groupId)
      .eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!branch || branch.branch_status !== "active") fail("invalid-branch");
  }

  if (succeedsAppointmentId) {
    const { data: predecessor, error } = await supabase.schema("makgotla").from("losika_leadership_appointments")
      .select("id,authority_id,losika_group_id,role_title,appointment_status,ends_at")
      .eq("id", succeedsAppointmentId).eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!predecessor || predecessor.losika_group_id !== groupId ||
        predecessor.appointment_status !== "ended" || !predecessor.ends_at ||
        predecessor.ends_at > (startsAt || new Date().toISOString().slice(0, 10)) ||
        predecessor.role_title.trim().toLowerCase() !== roleTitle.toLowerCase()) fail("invalid-predecessor");
  }

  const { error } = await supabase.schema("makgotla").from("losika_leadership_appointments").insert({
    authority_id: access.membership.authority_id,
    losika_group_id: groupId,
    branch_id: branchId || null,
    person_losika_membership_id: membershipId,
    role_title: roleTitle,
    succeeds_appointment_id: succeedsAppointmentId || null,
    appointment_basis: basis || null,
    appointment_status: "active",
    starts_at: startsAt || new Date().toISOString().slice(0, 10),
    notes: notes || null,
    created_by: access.user.id,
    verified_by: null,
    verified_at: null,
  });

  if (error) {
    console.error("Losika leadership appointment creation failed.", error.code);
    fail("unavailable");
  }
  redirect("/official/losika/governance?status=appointment-created");
}

export async function reviewLosikaLeadershipAppointment(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const action = String(formData.get("reviewAction") ?? "") as ReviewAction;
  if (!uuidPattern.test(appointmentId) || !["verify", "dispute", "end"].includes(action)) fail("invalid-review");

  const supabase = await createClient();
  const { data: appointment, error: lookupError } = await supabase.schema("makgotla")
    .from("losika_leadership_appointments")
    .select("id,appointment_status,verified_at")
    .eq("id", appointmentId).eq("authority_id", access.membership.authority_id).maybeSingle();

  if (lookupError) fail("unavailable");
  if (!appointment) fail("not-found");
  if (appointment.appointment_status === "ended") fail("already-ended");

  let update: Record<string, string | null> = {};
  if (action === "verify") {
    if (appointment.appointment_status !== "active") fail("invalid-state");
    if (appointment.verified_at) fail("already-verified");
    update = { verified_by: access.user.id, verified_at: new Date().toISOString() };
  } else if (action === "dispute") {
    update = { appointment_status: "disputed", verified_by: null, verified_at: null };
  } else {
    update = { appointment_status: "ended", ends_at: new Date().toISOString().slice(0, 10) };
  }

  const { error } = await supabase.schema("makgotla").from("losika_leadership_appointments")
    .update(update).eq("id", appointmentId).eq("authority_id", access.membership.authority_id);
  if (error) {
    console.error("Losika leadership review failed.", error.code);
    fail("unavailable");
  }
  redirect(`/official/losika/governance?status=${action === "verify" ? "appointment-verified" : action === "dispute" ? "appointment-disputed" : "appointment-ended"}`);
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type RelationshipStatus = "active" | "disputed" | "ended";

function fail(status: string): never {
  redirect(`/official/family?status=${status}`);
}

async function requireAuthorityAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function createPersonRelationship(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const personId = String(formData.get("personId") ?? "");
  const relatedPersonId = String(formData.get("relatedPersonId") ?? "");
  const relationshipCode = String(formData.get("relationshipCode") ?? "");
  const relationshipLabel = String(formData.get("relationshipLabel") ?? "").trim();

  const allowedCodes = new Set([
    "parent_of", "child_of", "spouse_of", "partner_of", "sibling_of",
    "guardian_of", "dependant_of", "grandparent_of", "grandchild_of", "other_relative_of",
  ]);

  if (
    !uuidPattern.test(personId) ||
    !uuidPattern.test(relatedPersonId) ||
    personId === relatedPersonId ||
    !allowedCodes.has(relationshipCode) ||
    relationshipLabel.length > 120
  ) fail("invalid");

  const supabase = await createClient();
  const [first, second] = await Promise.all([
    supabase.schema("makgotla").from("people").select("id")
      .eq("id", personId).eq("authority_id", access.membership.authority_id).maybeSingle(),
    supabase.schema("makgotla").from("people").select("id")
      .eq("id", relatedPersonId).eq("authority_id", access.membership.authority_id).maybeSingle(),
  ]);

  if (first.error || second.error) fail("unavailable");
  if (!first.data || !second.data) fail("invalid");

  const { data: existing, error: existingError } = await supabase
    .schema("makgotla").from("person_relationships").select("id")
    .eq("authority_id", access.membership.authority_id)
    .eq("person_id", personId)
    .eq("related_person_id", relatedPersonId)
    .eq("relationship_code", relationshipCode)
    .eq("relationship_status", "active")
    .maybeSingle();

  if (existingError) fail("unavailable");
  if (existing) fail("duplicate");

  const { error } = await supabase.schema("makgotla").from("person_relationships").insert({
    authority_id: access.membership.authority_id,
    person_id: personId,
    related_person_id: relatedPersonId,
    relationship_code: relationshipCode,
    relationship_label: relationshipLabel || null,
    relationship_status: "active",
    starts_at: new Date().toISOString().slice(0, 10),
    verified_by: null,
    verified_at: null,
  });

  if (error) {
    console.error("Person relationship creation failed.");
    fail("unavailable");
  }
  redirect("/official/family?status=relationship-added");
}

export async function reviewPersonRelationship(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const relationshipId = String(formData.get("relationshipId") ?? "");
  const action = String(formData.get("reviewAction") ?? "");

  if (!uuidPattern.test(relationshipId) || !["verify", "dispute", "end"].includes(action)) {
    fail("invalid");
  }

  const supabase = await createClient();
  const { data: relationship, error: lookupError } = await supabase
    .schema("makgotla").from("person_relationships")
    .select("id, relationship_status, verified_at")
    .eq("id", relationshipId)
    .eq("authority_id", access.membership.authority_id)
    .maybeSingle();

  if (lookupError) fail("unavailable");
  if (!relationship) fail("not-found");
  if (relationship.relationship_status === "ended") fail("already-ended");

  let update: Record<string, string | null> = {};
  if (action === "verify") {
    if (relationship.relationship_status !== "active") fail("invalid-state");
    if (relationship.verified_at) fail("already-verified");
    update = { verified_by: access.user.id, verified_at: new Date().toISOString() };
  } else if (action === "dispute") {
    update = { relationship_status: "disputed", verified_by: null, verified_at: null };
  } else {
    update = {
      relationship_status: "ended",
      ends_at: new Date().toISOString().slice(0, 10),
    };
  }

  const { error } = await supabase.schema("makgotla").from("person_relationships")
    .update(update).eq("id", relationshipId)
    .eq("authority_id", access.membership.authority_id);

  if (error) {
    console.error("Person relationship review failed.");
    fail("unavailable");
  }
  redirect(`/official/family?status=${action === "verify" ? "relationship-verified" : action === "dispute" ? "relationship-disputed" : "relationship-ended"}`);
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedPurposes = new Set([
  "community_registration",
  "proof_of_residence",
  "school_support_letter",
  "land_application",
  "livestock_registration",
  "other_authority_service",
]);

function fail(status: string): never {
  redirect(`/official/guardians?status=${status}`);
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

function ageOnDate(dateOfBirth: string, today = new Date().toISOString().slice(0, 10)): number {
  const birth = new Date(`${dateOfBirth}T00:00:00.000Z`);
  const current = new Date(`${today}T00:00:00.000Z`);
  let age = current.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    current.getUTCMonth() < birth.getUTCMonth() ||
    (current.getUTCMonth() === birth.getUTCMonth() && current.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export async function createMinorPerson(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const firstName = String(formData.get("legalFirstName") ?? "").trim();
  const middleNames = String(formData.get("legalMiddleNames") ?? "").trim();
  const surname = String(formData.get("legalSurname") ?? "").trim();
  const preferredName = String(formData.get("preferredName") ?? "").trim();
  const personNumber = String(formData.get("personNumber") ?? "").trim();
  const dateOfBirth = String(formData.get("dateOfBirth") ?? "").trim();

  if (
    firstName.length < 1 || firstName.length > 100 ||
    surname.length < 1 || surname.length > 100 ||
    middleNames.length > 200 || preferredName.length > 100 ||
    personNumber.length > 64 || !validDate(dateOfBirth) ||
    dateOfBirth > new Date().toISOString().slice(0, 10) ||
    ageOnDate(dateOfBirth) >= 18
  ) fail("invalid-minor");

  const supabase = await createClient();

  if (personNumber) {
    const { data: duplicate, error: duplicateError } = await supabase
      .schema("makgotla").from("people").select("id")
      .eq("authority_id", access.membership.authority_id)
      .eq("person_number", personNumber).limit(1).maybeSingle();
    if (duplicateError) fail("unavailable");
    if (duplicate) fail("duplicate-person-number");
  }

  const { error } = await supabase.schema("makgotla").from("people").insert({
    authority_id: access.membership.authority_id,
    legal_first_name: firstName,
    legal_middle_names: middleNames || null,
    legal_surname: surname,
    preferred_name: preferredName || null,
    person_number: personNumber || null,
    date_of_birth: dateOfBirth,
    person_status: "active",
    created_by: access.user.id,
  });

  if (error) {
    console.error("Minor person record creation failed.");
    fail("unavailable");
  }
  redirect("/official/guardians?status=minor-created");
}

export async function submitGuardianRepresentation(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const minorPersonId = String(formData.get("minorPersonId") ?? "");
  const guardianPersonId = String(formData.get("guardianPersonId") ?? "");
  const representationType = String(formData.get("representationType") ?? "");
  const relationshipId = String(formData.get("relationshipId") ?? "");
  const evidenceReference = String(formData.get("evidenceReference") ?? "").trim();
  const evidenceNotes = String(formData.get("evidenceNotes") ?? "").trim();
  const endsAt = String(formData.get("endsAt") ?? "").trim();
  const purposes = formData.getAll("purposes").map((value) => String(value));

  if (
    !uuidPattern.test(minorPersonId) || !uuidPattern.test(guardianPersonId) ||
    minorPersonId === guardianPersonId || !uuidPattern.test(relationshipId) ||
    !["parent", "legal_guardian", "court_appointed", "caregiver", "other"].includes(representationType) ||
    purposes.length < 1 || purposes.length > 10 ||
    purposes.some((purpose) => !allowedPurposes.has(purpose)) ||
    evidenceReference.length > 200 || evidenceNotes.length > 2000 ||
    (endsAt && !validDate(endsAt))
  ) fail("invalid-request");

  const today = new Date().toISOString().slice(0, 10);
  if (endsAt && endsAt < today) fail("invalid-request");

  const supabase = await createClient();
  const [{ data: minor, error: minorError }, { data: guardian, error: guardianError }] = await Promise.all([
    supabase.schema("makgotla").from("people")
      .select("id,date_of_birth,person_status")
      .eq("id", minorPersonId).eq("authority_id", access.membership.authority_id).maybeSingle(),
    supabase.schema("makgotla").from("people")
      .select("id,date_of_birth,person_status")
      .eq("id", guardianPersonId).eq("authority_id", access.membership.authority_id).maybeSingle(),
  ]);

  if (minorError || guardianError) fail("unavailable");
  if (!minor || !guardian || minor.person_status !== "active" || guardian.person_status !== "active") fail("invalid-request");
  if (!minor.date_of_birth || ageOnDate(minor.date_of_birth) >= 18) fail("person-not-minor");
  if (!guardian.date_of_birth || ageOnDate(guardian.date_of_birth) < 18) fail("guardian-not-adult");

  const { data: relationship, error: relationshipError } = await supabase
    .schema("makgotla").from("person_relationships")
    .select("id")
    .eq("id", relationshipId)
    .eq("authority_id", access.membership.authority_id)
    .eq("person_id", guardianPersonId)
    .eq("related_person_id", minorPersonId)
    .in("relationship_code", ["guardian_of", "parent_of"])
    .eq("relationship_status", "active")
    .not("verified_at", "is", null)
    .maybeSingle();

  if (relationshipError) fail("unavailable");
  if (!relationship) fail("guardian-relationship-unverified");

  // Close an approved representation whose validity period has already elapsed.
  await supabase.schema("makgotla").from("guardian_representations")
    .update({ status: "expired", updated_at: new Date().toISOString() })
    .eq("authority_id", access.membership.authority_id)
    .eq("minor_person_id", minorPersonId)
    .eq("guardian_person_id", guardianPersonId)
    .eq("status", "approved")
    .lt("ends_at", today);

  const { error } = await supabase.schema("makgotla").from("guardian_representations").insert({
    authority_id: access.membership.authority_id,
    minor_person_id: minorPersonId,
    guardian_person_id: guardianPersonId,
    relationship_id: relationship.id,
    representation_type: representationType,
    requested_purposes: purposes,
    evidence_reference: evidenceReference || null,
    evidence_notes: evidenceNotes || null,
    status: "pending",
    starts_at: today,
    ends_at: endsAt || null,
    submitted_by: access.user.id,
  });

  if (error) {
    console.error("Guardian representation request creation failed.");
    if (error.code === "23505") fail("duplicate-open-request");
    fail("unavailable");
  }
  redirect("/official/guardians?status=request-submitted");
}

export async function reviewGuardianRepresentation(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const requestId = String(formData.get("requestId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reviewNotes = String(formData.get("reviewNotes") ?? "").trim();

  if (!uuidPattern.test(requestId) || !["approved", "rejected"].includes(decision) || reviewNotes.length > 2000) {
    fail("invalid-review");
  }
  if (decision === "rejected" && reviewNotes.length < 3) fail("review-reason-required");

  const supabase = await createClient();
  const { data: request, error: requestError } = await supabase
    .schema("makgotla").from("guardian_representations")
    .select("id,status,authority_id,minor_person_id,guardian_person_id,relationship_id,evidence_reference,ends_at")
    .eq("id", requestId)
    .eq("authority_id", access.membership.authority_id)
    .maybeSingle();

  if (requestError) fail("unavailable");
  if (!request || request.status !== "pending") fail("request-not-pending");
  if (decision === "approved" && !request.evidence_reference) fail("evidence-reference-required");
  const today = new Date().toISOString().slice(0, 10);
  if (decision === "approved" && request.ends_at && request.ends_at < today) fail("request-expired");

  if (decision === "approved") {
    const [{ data: minor, error: minorError }, { data: guardian, error: guardianError }, { data: relationship, error: relationshipError }] = await Promise.all([
      supabase.schema("makgotla").from("people").select("date_of_birth,person_status")
        .eq("id", request.minor_person_id).eq("authority_id", access.membership.authority_id).maybeSingle(),
      supabase.schema("makgotla").from("people").select("date_of_birth,person_status")
        .eq("id", request.guardian_person_id).eq("authority_id", access.membership.authority_id).maybeSingle(),
      supabase.schema("makgotla").from("person_relationships").select("id")
        .eq("id", request.relationship_id).eq("authority_id", access.membership.authority_id)
        .eq("person_id", request.guardian_person_id).eq("related_person_id", request.minor_person_id)
        .in("relationship_code", ["guardian_of", "parent_of"])
        .eq("relationship_status", "active").not("verified_at", "is", null).maybeSingle(),
    ]);

    if (minorError || guardianError || relationshipError) fail("unavailable");
    if (!minor || !guardian || !minor.date_of_birth || !guardian.date_of_birth ||
        minor.person_status !== "active" || guardian.person_status !== "active" ||
        ageOnDate(minor.date_of_birth) >= 18 || ageOnDate(guardian.date_of_birth) < 18 ||
        !relationship) fail("eligibility-changed");
  }

  const { data: updated, error: updateError } = await supabase
    .schema("makgotla").from("guardian_representations")
    .update({
      status: decision,
      reviewed_by: access.user.id,
      reviewed_at: new Date().toISOString(),
      review_notes: reviewNotes || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("authority_id", access.membership.authority_id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (updateError || !updated) fail("unavailable");
  redirect(`/official/guardians?status=${decision}`);
}

export async function revokeGuardianRepresentation(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const requestId = String(formData.get("requestId") ?? "");
  const reason = String(formData.get("revocationReason") ?? "").trim();
  if (!uuidPattern.test(requestId) || reason.length < 3 || reason.length > 2000) fail("invalid-revocation");

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .schema("makgotla").from("guardian_representations")
    .update({
      status: "revoked",
      revoked_by: access.user.id,
      revoked_at: new Date().toISOString(),
      revocation_reason: reason,
      updated_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("authority_id", access.membership.authority_id)
    .eq("status", "approved")
    .select("id")
    .maybeSingle();

  if (error || !updated) fail("not-revocable");
  redirect("/official/guardians?status=revoked");
}

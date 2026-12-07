"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

function fail(status: string): never {
  redirect(`/official/households?status=${status}`);
}

async function requireAuthorityAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}

export async function createHousehold(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const householdName = String(formData.get("householdName") ?? "").trim();
  const householdCode = String(formData.get("householdCode") ?? "").trim();
  const addressLine1 = String(formData.get("addressLine1") ?? "").trim();
  const villageOrArea = String(formData.get("villageOrArea") ?? "").trim();

  if (
    householdName.length < 1 || householdName.length > 160 ||
    householdCode.length > 64 || addressLine1.length > 200 ||
    villageOrArea.length > 120
  ) fail("invalid");

  const supabase = await createClient();
  if (householdCode) {
    const { data: existing, error: lookupError } = await supabase
      .schema("makgotla")
      .from("households")
      .select("id")
      .eq("authority_id", access.membership.authority_id)
      .eq("household_code", householdCode)
      .maybeSingle();
    if (lookupError) fail("unavailable");
    if (existing) fail("duplicate-code");
  }

  const { error } = await supabase.schema("makgotla").from("households").insert({
    authority_id: access.membership.authority_id,
    household_name: householdName,
    household_code: householdCode || null,
    address_line_1: addressLine1 || null,
    village_or_area: villageOrArea || null,
    created_by: access.user.id,
  });

  if (error) {
    console.error("Household creation failed.");
    fail("unavailable");
  }
  redirect("/official/households?status=household-created");
}

export async function addHouseholdMember(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const householdId = String(formData.get("householdId") ?? "");
  const personId = String(formData.get("personId") ?? "");
  const relationship = String(formData.get("relationship") ?? "").trim();
  const isRepresentative = formData.get("isRepresentative") === "on";

  if (
    !/^[0-9a-f-]{36}$/i.test(householdId) ||
    !/^[0-9a-f-]{36}$/i.test(personId) ||
    relationship.length > 80
  ) fail("invalid");

  const supabase = await createClient();
  const [{ data: household, error: householdError }, { data: person, error: personError }] =
    await Promise.all([
      supabase.schema("makgotla").from("households").select("id")
        .eq("id", householdId).eq("authority_id", access.membership.authority_id).maybeSingle(),
      supabase.schema("makgotla").from("people").select("id")
        .eq("id", personId).eq("authority_id", access.membership.authority_id).maybeSingle(),
    ]);

  if (householdError || personError) fail("unavailable");
  if (!household || !person) fail("invalid");

  const { data: duplicate, error: duplicateError } = await supabase
    .schema("makgotla").from("household_memberships").select("id")
    .eq("authority_id", access.membership.authority_id)
    .eq("household_id", householdId).eq("person_id", personId)
    .eq("membership_status", "active").maybeSingle();

  if (duplicateError) fail("unavailable");
  if (duplicate) fail("already-member");

  if (isRepresentative) {
    const { data: currentRepresentative, error: representativeError } = await supabase
      .schema("makgotla").from("household_memberships").select("id")
      .eq("authority_id", access.membership.authority_id)
      .eq("household_id", householdId)
      .eq("membership_status", "active")
      .eq("is_household_representative", true)
      .maybeSingle();

    if (representativeError) fail("unavailable");
    if (currentRepresentative) fail("representative-exists");
  }

  const { error } = await supabase.schema("makgotla").from("household_memberships").insert({
    authority_id: access.membership.authority_id,
    household_id: householdId,
    person_id: personId,
    relationship_to_household: relationship || null,
    is_household_representative: isRepresentative,
    membership_status: "active",
    starts_at: new Date().toISOString().slice(0, 10),
  });

  if (error) {
    console.error("Household membership creation failed.");
    fail("unavailable");
  }

  redirect("/official/households?status=member-added");
}

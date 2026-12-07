"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

function fail(): never {
  redirect("/official/people?status=error");
}

export async function createPerson(formData: FormData) {
  const access = await verifyOfficialAccess();

  if (
    access.status !== "authorised" ||
    access.membership.role_code !== "authority_admin"
  ) {
    redirect("/official?error=unauthorised");
  }

  const firstName = String(formData.get("legalFirstName") ?? "").trim();
  const middleNames = String(formData.get("legalMiddleNames") ?? "").trim();
  const surname = String(formData.get("legalSurname") ?? "").trim();
  const preferredName = String(formData.get("preferredName") ?? "").trim();
  const personNumber = String(formData.get("personNumber") ?? "").trim();
  const dateOfBirth = String(formData.get("dateOfBirth") ?? "").trim();

  if (
    firstName.length < 1 ||
    firstName.length > 100 ||
    surname.length < 1 ||
    surname.length > 100 ||
    middleNames.length > 200 ||
    preferredName.length > 100 ||
    personNumber.length > 64
  ) {
    fail();
  }

  if (dateOfBirth) {
    const parsed = new Date(`${dateOfBirth}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== dateOfBirth ||
      dateOfBirth > new Date().toISOString().slice(0, 10)
    ) {
      fail();
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .schema("makgotla")
    .from("people")
    .insert({
      authority_id: access.membership.authority_id,
      legal_first_name: firstName,
      legal_middle_names: middleNames || null,
      legal_surname: surname,
      preferred_name: preferredName || null,
      person_number: personNumber || null,
      date_of_birth: dateOfBirth || null,
      created_by: access.user.id,
    });

  if (error) {
    console.error("Person record creation failed.");
    fail();
  }

  redirect("/official/people?status=created");
}

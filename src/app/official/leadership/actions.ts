"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type ReviewAction = "verify" | "dispute" | "end" | "withdraw";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(status: string): never {
  redirect(`/official/leadership?status=${status}`);
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function requireAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}

export async function createOfficeType(formData: FormData) {
  const access = await requireAdmin();
  const code = String(formData.get("code") ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const allowsActing = formData.get("allowsActing") === "on";
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(code) || title.length < 2 || title.length > 120 ||
      category.length < 2 || category.length > 80 || description.length > 2000) fail("invalid-office");

  const supabase = await createClient();
  const { error } = await supabase.schema("makgotla").from("traditional_office_types").insert({
    authority_id: access.membership.authority_id, code, title, office_category: category,
    description: description || null, allows_acting: allowsActing, is_active: true, created_by: access.user.id,
  });
  if (error) {
    console.error("Traditional office type creation failed.", error.code);
    fail(error.code === "23505" ? "duplicate-office" : "unavailable");
  }
  redirect("/official/leadership?status=office-created");
}

export async function updateOfficeType(formData: FormData) {
  const access = await requireAdmin();
  const officeId = String(formData.get("officeId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const allowsActing = formData.get("allowsActing") === "on";
  const isActive = formData.get("isActive") === "on";
  if (!uuidPattern.test(officeId) || title.length < 2 || title.length > 120 ||
      category.length < 2 || category.length > 80 || description.length > 2000) fail("invalid-office");

  const supabase = await createClient();
  const { error } = await supabase.schema("makgotla").from("traditional_office_types")
    .update({ title, office_category: category, description: description || null, allows_acting: allowsActing, is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", officeId).eq("authority_id", access.membership.authority_id);
  if (error) fail("unavailable");
  redirect("/official/leadership?status=office-updated");
}

export async function createOfficeAppointment(formData: FormData) {
  const access = await requireAdmin();
  const officeTypeId = String(formData.get("officeTypeId") ?? "");
  const personId = String(formData.get("personId") ?? "");
  const unitId = String(formData.get("unitId") ?? "");
  const predecessorId = String(formData.get("predecessorId") ?? "");
  const kind = String(formData.get("kind") ?? "substantive");
  const startsAt = String(formData.get("startsAt") ?? "");
  const basis = String(formData.get("basis") ?? "").trim();
  const reference = String(formData.get("reference") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (!uuidPattern.test(officeTypeId) || !uuidPattern.test(personId) ||
      (unitId && !uuidPattern.test(unitId)) || (predecessorId && !uuidPattern.test(predecessorId)) ||
      !["substantive", "acting", "interim"].includes(kind) || !validDate(startsAt) ||
      basis.length > 500 || reference.length > 120 || notes.length > 2000) fail("invalid-appointment");

  const supabase = await createClient();
  const [{ data: office, error: officeError }, { data: person, error: personError }] = await Promise.all([
    supabase.schema("makgotla").from("traditional_office_types").select("id,is_active,allows_acting")
      .eq("id", officeTypeId).eq("authority_id", access.membership.authority_id).maybeSingle(),
    supabase.schema("makgotla").from("people").select("id,person_status")
      .eq("id", personId).eq("authority_id", access.membership.authority_id).maybeSingle(),
  ]);
  if (officeError || personError) fail("unavailable");
  if (!office || !office.is_active || !person || person.person_status !== "active") fail("invalid-appointment");
  if (kind !== "substantive" && !office.allows_acting) fail("acting-not-allowed");

  if (unitId) {
    const { data: unit, error } = await supabase.schema("makgotla").from("governance_units")
      .select("id,status").eq("id", unitId).eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!unit || unit.status !== "active") fail("invalid-unit");
  }

  if (predecessorId) {
    const { data: predecessor, error } = await supabase.schema("makgotla").from("traditional_office_appointments")
      .select("id,office_type_id,governance_unit_id,appointment_status,ends_at")
      .eq("id", predecessorId).eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!predecessor || predecessor.office_type_id !== officeTypeId ||
        predecessor.governance_unit_id !== (unitId || null) || predecessor.appointment_status !== "ended" ||
        !predecessor.ends_at || predecessor.ends_at > startsAt) fail("invalid-predecessor");
  }

  const { error } = await supabase.schema("makgotla").from("traditional_office_appointments").insert({
    authority_id: access.membership.authority_id, office_type_id: officeTypeId,
    governance_unit_id: unitId || null, person_id: personId, appointment_kind: kind,
    appointment_status: "pending", starts_at: startsAt, succeeds_appointment_id: predecessorId || null,
    appointment_basis: basis || null, reference_number: reference || null, notes: notes || null,
    created_by: access.user.id,
  });
  if (error) {
    console.error("Traditional office appointment creation failed.", error.code);
    fail(error.code === "23505" ? "appointment-conflict" : "unavailable");
  }
  redirect("/official/leadership?status=appointment-created");
}

export async function reviewOfficeAppointment(formData: FormData) {
  const access = await requireAdmin();
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const action = String(formData.get("reviewAction") ?? "") as ReviewAction;
  if (!uuidPattern.test(appointmentId) || !["verify", "dispute", "end", "withdraw"].includes(action)) fail("invalid-review");

  const supabase = await createClient();
  const { data: appointment, error: lookupError } = await supabase.schema("makgotla")
    .from("traditional_office_appointments").select("id,appointment_status,verified_at")
    .eq("id", appointmentId).eq("authority_id", access.membership.authority_id).maybeSingle();
  if (lookupError) fail("unavailable");
  if (!appointment) fail("not-found");
  if (["ended", "withdrawn"].includes(appointment.appointment_status)) fail("already-closed");

  const update: Record<string, string | null> = {};
  if (action === "verify") {
    if (appointment.appointment_status !== "pending" || appointment.verified_at) fail("invalid-state");
    update = { appointment_status: "active", verified_by: access.user.id, verified_at: new Date().toISOString() };
  } else if (action === "dispute") {
    update = { appointment_status: "disputed", verified_by: null, verified_at: null };
  } else if (action === "end") {
    update = { appointment_status: "ended", ends_at: new Date().toISOString().slice(0, 10) };
  } else {
    if (appointment.appointment_status !== "pending") fail("invalid-state");
    update = { appointment_status: "withdrawn" };
  }
  const { error } = await supabase.schema("makgotla").from("traditional_office_appointments")
    .update(update).eq("id", appointmentId).eq("authority_id", access.membership.authority_id);
  if (error) {
    console.error("Traditional office appointment review failed.", error.code);
    fail("unavailable");
  }
  redirect(`/official/leadership?status=appointment-${action === "verify" ? "verified" : action === "dispute" ? "disputed" : action === "end" ? "ended" : "withdrawn"}`);
}

export async function createOfficeVacancy(formData: FormData) {
  const access = await requireAdmin();
  const officeTypeId = String(formData.get("officeTypeId") ?? "");
  const unitId = String(formData.get("unitId") ?? "");
  const openedAt = String(formData.get("openedAt") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (!uuidPattern.test(officeTypeId) || (unitId && !uuidPattern.test(unitId)) || !validDate(openedAt) ||
      reason.length > 500 || notes.length > 2000) fail("invalid-vacancy");

  const supabase = await createClient();
  const { data: office, error: officeError } = await supabase.schema("makgotla").from("traditional_office_types")
    .select("id,is_active").eq("id", officeTypeId).eq("authority_id", access.membership.authority_id).maybeSingle();
  if (officeError) fail("unavailable");
  if (!office || !office.is_active) fail("invalid-office");
  if (unitId) {
    const { data: unit, error } = await supabase.schema("makgotla").from("governance_units")
      .select("id,status").eq("id", unitId).eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!unit || unit.status !== "active") fail("invalid-unit");
  }
  const { error } = await supabase.schema("makgotla").from("traditional_office_vacancies").insert({
    authority_id: access.membership.authority_id, office_type_id: officeTypeId,
    governance_unit_id: unitId || null, opened_at: openedAt, reason: reason || null,
    notes: notes || null, created_by: access.user.id,
  });
  if (error) {
    console.error("Traditional office vacancy creation failed.", error.code);
    fail("unavailable");
  }
  redirect("/official/leadership?status=vacancy-created");
}

export async function closeOfficeVacancy(formData: FormData) {
  const access = await requireAdmin();
  const vacancyId = String(formData.get("vacancyId") ?? "");
  const closeDate = String(formData.get("closeDate") ?? "");
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const mode = String(formData.get("mode") ?? "close");
  if (!uuidPattern.test(vacancyId) || !validDate(closeDate) ||
      (appointmentId && !uuidPattern.test(appointmentId)) || !["close", "fill"].includes(mode) ||
      (mode === "fill" && !appointmentId)) fail("invalid-vacancy");

  const supabase = await createClient();
  const { data: vacancy, error: lookupError } = await supabase.schema("makgotla").from("traditional_office_vacancies")
    .select("id,office_type_id,governance_unit_id,vacancy_status,opened_at")
    .eq("id", vacancyId).eq("authority_id", access.membership.authority_id).maybeSingle();
  if (lookupError) fail("unavailable");
  if (!vacancy || vacancy.vacancy_status !== "open" || closeDate < vacancy.opened_at) fail("invalid-vacancy");

  const update: Record<string, string | null> = {
    vacancy_status: mode === "fill" ? "filled" : "closed",
    closed_at: closeDate,
    closed_by: access.user.id,
    filled_by_appointment_id: null,
  };
  if (mode === "fill") {
    const { data: appointment, error } = await supabase.schema("makgotla").from("traditional_office_appointments")
      .select("id,office_type_id,governance_unit_id,appointment_status,verified_at,starts_at")
      .eq("id", appointmentId).eq("authority_id", access.membership.authority_id).maybeSingle();
    if (error) fail("unavailable");
    if (!appointment || appointment.office_type_id !== vacancy.office_type_id ||
        appointment.governance_unit_id !== vacancy.governance_unit_id ||
        appointment.appointment_status !== "active" || !appointment.verified_at ||
        appointment.starts_at > closeDate) fail("invalid-fill-appointment");
    update.filled_by_appointment_id = appointmentId;
  }
  const { error } = await supabase.schema("makgotla").from("traditional_office_vacancies")
    .update(update).eq("id", vacancyId).eq("authority_id", access.membership.authority_id);
  if (error) {
    console.error("Traditional office vacancy closure failed.", error.code);
    fail("unavailable");
  }
  redirect(`/official/leadership?status=vacancy-${mode === "fill" ? "filled" : "closed"}`);
}

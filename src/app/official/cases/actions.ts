"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const serviceTables = {
  proof_of_residence: "proof_of_residence_applications",
  land_application: "land_applications",
  community_registration: "community_registration_requests",
} as const;
type ServiceType = keyof typeof serviceTables;

function value(data: FormData, key: string, max: number) {
  return String(data.get(key) ?? "").trim().slice(0, max);
}
function result(code: string): never {
  redirect(`/official/cases?status=${code}`);
}
async function requireAuthorityAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}
function validDate(value: string) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function assignApplicationCaseAction(formData: FormData) {
  const access = await requireAuthorityAdmin();
  const serviceTypeValue = value(formData, "serviceType", 40);
  if (!["proof_of_residence", "land_application", "community_registration"].includes(serviceTypeValue)) result("invalid");
  const serviceType = serviceTypeValue as ServiceType;
  const applicationId = value(formData, "applicationId", 64);
  const assigneeUserId = value(formData, "assigneeUserId", 64);
  const dueDate = value(formData, "dueDate", 10);
  const reason = value(formData, "reason", 1000);
  if (!uuid.test(applicationId) || !uuid.test(assigneeUserId)
      || !validDate(dueDate) || reason.length < 3) result("invalid");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
  if (dueDate && dueDate < today) result("invalid");

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: membership, error: membershipError } = await admin.schema("makgotla")
    .from("authority_memberships")
    .select("id,user_id")
    .eq("authority_id", access.membership.authority_id)
    .eq("user_id", assigneeUserId)
    .eq("role_code", "governance_official")
    .eq("membership_status", "active")
    .not("governance_unit_id", "is", null)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .limit(1)
    .maybeSingle();
  if (membershipError || !membership) result("ineligible-assignee");

  const table = serviceTables[serviceType];
  const { data: application, error: applicationError } = await admin.schema("makgotla")
    .from(table)
    .select("id,status")
    .eq("id", applicationId)
    .eq("authority_id", access.membership.authority_id)
    .maybeSingle();
  if (applicationError || !application) result("case-not-found");
  const finalStatuses = ["approved", "issued", "rejected", "withdrawn", "cancelled", "completed"];
  if (finalStatuses.includes(application.status)) result("case-closed");
  if (serviceType === "community_registration" && application.status !== "pending") result("case-closed");

  const { error } = await admin.schema("makgotla").rpc("assign_application_case", {
    p_authority_id: access.membership.authority_id,
    p_service_type: serviceType,
    p_application_id: applicationId,
    p_assignee_user_id: assigneeUserId,
    p_actor_user_id: access.user.id,
    p_due_date: dueDate || null,
    p_reason: reason,
  });
  if (error) {
    console.error("Application assignment failed", error.code);
    result(error.code === "23505" ? "assignment-conflict" : "assignment-failed");
  }
  revalidatePath("/official/cases");
  revalidatePath("/official/intake");
  revalidatePath("/official/my-cases");
  redirect("/official/cases?status=assigned");
}

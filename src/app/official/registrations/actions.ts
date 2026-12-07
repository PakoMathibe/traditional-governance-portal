"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

export async function reviewRegistration(formData: FormData) {
  const access = await verifyOfficialAccess();

  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }

  const requestId = String(formData.get("requestId") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const notes = String(formData.get("reviewNotes") ?? "").trim();

  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["approved", "rejected"].includes(decision) || notes.length > 2000) {
    redirect("/official/registrations?status=invalid");
  }

  const admin = createAdminClient();
  const { data: request, error: requestError } = await admin
    .schema("makgotla")
    .from("community_registration_requests")
    .select("id, user_id, authority_id, person_id, status")
    .eq("id", requestId)
    .eq("authority_id", access.membership.authority_id)
    .maybeSingle();

  if (requestError || !request || request.status !== "pending" || !request.person_id) {
    redirect("/official/registrations?status=unavailable");
  }

  const { data: authResult, error: authError } = await admin.auth.admin.getUserById(request.user_id);
  if (authError || !authResult.user?.email_confirmed_at) {
    redirect("/official/registrations?status=email-unverified");
  }

  const { error } = await admin.schema("makgotla").rpc("review_community_registration", {
    p_registration_request_id: request.id,
    p_reviewer_id: access.user.id,
    p_decision: decision,
    p_review_notes: notes || null,
  });

  if (error) {
    console.error("Community registration review failed.");
    redirect("/official/registrations?status=unavailable");
  }

  redirect(`/official/registrations?status=${decision}`);
}

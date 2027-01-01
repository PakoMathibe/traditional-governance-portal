"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const events = ["request_submitted","supervisor_action_required","request_approved","request_rejected","request_cancelled","supervisor_reminder"];
export async function saveWorkforceNotificationRule(formData: FormData) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");
  const eventType = String(formData.get("eventType") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!events.includes(eventType) || title.length < 2 || title.length > 160 || message.length < 2 || message.length > 1200) {
    redirect("/official/workforce/notifications?status=invalid");
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/official-access");
  const { error } = await supabase.schema("makgotla").from("workforce_leave_notification_rules").upsert({
    authority_id: access.membership.authority_id,
    event_type: eventType,
    is_enabled: formData.get("enabled") === "on",
    title_template: title,
    message_template: message,
    updated_by: user.id,
    updated_at: new Date().toISOString()
  }, { onConflict: "authority_id,event_type" });
  if (error) {
    console.error("Notification rule save failed:", error.code);
    redirect("/official/workforce/notifications?status=unavailable");
  }
  revalidatePath("/official/workforce/notifications");
  redirect("/official/workforce/notifications?status=saved");
}

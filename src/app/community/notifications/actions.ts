"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function markCommunityNotificationRead(formData: FormData) {
  const notificationId = String(formData.get("notificationId") ?? "").trim();
  if (!uuid.test(notificationId)) redirect("/community/notifications?status=error");

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: notification, error: notificationError } = await supabase
    .schema("makgotla")
    .from("succession_notifications")
    .select("id,authority_id,person_id,read_at")
    .eq("id", notificationId)
    .maybeSingle();

  if (notificationError || !notification || notification.read_at) {
    redirect("/community/notifications?status=error");
  }

  const { data: link, error: linkError } = await supabase
    .schema("makgotla")
    .from("person_account_links")
    .select("id")
    .eq("user_id", user.id)
    .eq("authority_id", notification.authority_id)
    .eq("person_id", notification.person_id)
    .eq("link_type", "self")
    .eq("verification_status", "verified")
    .maybeSingle();

  if (linkError || !link) redirect("/community/notifications?status=error");

  const { data: updated, error: updateError } = await supabase
    .schema("makgotla")
    .from("succession_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("authority_id", notification.authority_id)
    .eq("person_id", notification.person_id)
    .is("read_at", null)
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    console.error("Community notification acknowledgement failed:", updateError?.code ?? "No row updated");
    redirect("/community/notifications?status=error");
  }

  revalidatePath("/community");
  revalidatePath("/community/notifications");
  redirect("/community/notifications?status=read");
}


export async function markWorkforceLeaveNotificationRead(formData: FormData) {
  const notificationId = String(formData.get("notificationId") ?? "").trim();
  if (!uuid.test(notificationId)) redirect("/community/notifications?status=error");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: notification, error: notificationError } = await supabase.schema("makgotla")
    .from("workforce_leave_notifications")
    .select("id,authority_id,recipient_person_id,read_at")
    .eq("id", notificationId).maybeSingle();
  if (notificationError || !notification || notification.read_at) redirect("/community/notifications?status=error");
  const { data: link, error: linkError } = await supabase.schema("makgotla").from("person_account_links")
    .select("id").eq("user_id", user.id).eq("authority_id", notification.authority_id)
    .eq("person_id", notification.recipient_person_id).eq("link_type", "self")
    .eq("verification_status", "verified").maybeSingle();
  if (linkError || !link) redirect("/community/notifications?status=error");
  const { data: updated, error: updateError } = await supabase.schema("makgotla")
    .from("workforce_leave_notifications").update({ read_at: new Date().toISOString() })
    .eq("id", notificationId).eq("authority_id", notification.authority_id)
    .eq("recipient_person_id", notification.recipient_person_id).is("read_at", null)
    .select("id").maybeSingle();
  if (updateError || !updated) {
    console.error("Workforce leave notification acknowledgement failed:", updateError?.code ?? "No row updated");
    redirect("/community/notifications?status=error");
  }
  revalidatePath("/community");
  revalidatePath("/community/notifications");
  revalidatePath("/community/workforce/approvals");
  redirect("/community/notifications?status=read");
}


export async function markGovernanceWorkflowNotificationRead(formData: FormData) {
  const notificationId = String(formData.get("notificationId") ?? "").trim();
  if (!uuid.test(notificationId)) redirect("/community/notifications?status=error");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: notification, error: lookupError } = await supabase.schema("makgotla").from("governance_workflow_notifications")
    .select("id,authority_id,person_id,read_at").eq("id", notificationId).maybeSingle();
  if (lookupError || !notification || notification.read_at) redirect("/community/notifications?status=error");
  const { data: link, error: linkError } = await supabase.schema("makgotla").from("person_account_links")
    .select("id").eq("user_id", user.id).eq("authority_id", notification.authority_id).eq("person_id", notification.person_id)
    .eq("link_type", "self").eq("verification_status", "verified").maybeSingle();
  if (linkError || !link) redirect("/community/notifications?status=error");
  const { data: updated, error: updateError } = await supabase.schema("makgotla").from("governance_workflow_notifications")
    .update({ read_at: new Date().toISOString() }).eq("id", notificationId).eq("authority_id", notification.authority_id)
    .eq("person_id", notification.person_id).is("read_at", null).select("id").maybeSingle();
  if (updateError || !updated) redirect("/community/notifications?status=error");
  revalidatePath("/community/notifications");
  redirect("/community/notifications?status=read");
}

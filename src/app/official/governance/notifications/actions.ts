"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
const events=["invited","status_changed","cancelled","rescheduled","assigned","progress_updated","rsvp_response","rsvp_reminder","pack_published","pack_superseded","pack_corrected","pack_withdrawn"];
export async function saveGovernanceNotificationRule(formData:FormData){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const eventType=String(formData.get("eventType")??"");
 if(!events.includes(eventType))redirect("/official/governance/notifications?status=invalid");
 const db=await createClient(),{data:{user}}=await db.auth.getUser();
 if(!user)redirect("/official-access");
 const {error}=await db.schema("makgotla").from("governance_workflow_notification_rules").upsert({
  authority_id:access.membership.authority_id,event_type:eventType,is_enabled:formData.get("enabled")==="on",updated_by:user.id,updated_at:new Date().toISOString()
 },{onConflict:"authority_id,event_type"});
 if(error){console.error("Governance notification rule save failed:",error.code);redirect("/official/governance/notifications?status=unavailable");}
 revalidatePath("/official/governance/notifications");revalidatePath("/community/notifications");
 redirect("/official/governance/notifications?status=saved");
}

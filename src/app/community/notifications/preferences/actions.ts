"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const events=["request_submitted","supervisor_action_required","request_approved","request_rejected","request_cancelled","supervisor_reminder"];
export async function saveWorkforceNotificationPreference(formData:FormData){
 const authorityId=String(formData.get("authorityId")??""),personId=String(formData.get("personId")??""),eventType=String(formData.get("eventType")??"");
 if(!uuid.test(authorityId)||!uuid.test(personId)||!events.includes(eventType))redirect("/community/notifications/preferences?status=invalid");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links").select("id")
  .eq("user_id",user.id).eq("authority_id",authorityId).eq("person_id",personId).eq("link_type","self").eq("verification_status","verified").maybeSingle();
 if(linkError||!link)redirect("/community/notifications/preferences?status=invalid");
 const {error}=await supabase.schema("makgotla").from("workforce_leave_notification_preferences").upsert({
  authority_id:authorityId,person_id:personId,event_type:eventType,enabled:formData.get("enabled")==="on",updated_at:new Date().toISOString()
 },{onConflict:"authority_id,person_id,event_type"});
 if(error){console.error("Notification preference save failed:",error.code);redirect("/community/notifications/preferences?status=unavailable");}
 revalidatePath("/community/notifications");revalidatePath("/community/notifications/preferences");
 redirect("/community/notifications/preferences?status=saved");
}

const governanceEvents=["invited","status_changed","cancelled","rescheduled","assigned","progress_updated","rsvp_response","rsvp_reminder","pack_published","pack_superseded","pack_corrected","pack_withdrawn"];
export async function saveGovernanceNotificationPreference(formData:FormData){
 const authorityId=String(formData.get("authorityId")??""),personId=String(formData.get("personId")??""),eventType=String(formData.get("eventType")??"");
 if(!uuid.test(authorityId)||!uuid.test(personId)||!governanceEvents.includes(eventType))redirect("/community/notifications/preferences?status=invalid");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links").select("id")
  .eq("user_id",user.id).eq("authority_id",authorityId).eq("person_id",personId).eq("link_type","self").eq("verification_status","verified").maybeSingle();
 if(linkError||!link)redirect("/community/notifications/preferences?status=invalid");
 const {error}=await supabase.schema("makgotla").from("governance_workflow_notification_preferences").upsert({
  authority_id:authorityId,person_id:personId,event_type:eventType,enabled:formData.get("enabled")==="on",updated_at:new Date().toISOString()
 },{onConflict:"authority_id,person_id,event_type"});
 if(error){console.error("Governance notification preference save failed:",error.code);redirect("/community/notifications/preferences?status=unavailable");}
 revalidatePath("/community/notifications");revalidatePath("/community/notifications/preferences");
 redirect("/community/notifications/preferences?status=saved");
}

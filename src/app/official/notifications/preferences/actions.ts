"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
export async function saveOfficialNotificationPreference(formData:FormData){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||!("membership" in access))redirect("/official-access?error=unauthorised");
 if(String(formData.get("category")??"")!=="case_assignment")redirect("/official/notifications/preferences?status=error");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/official-access");
 const {error}=await supabase.schema("makgotla").from("official_notification_preferences").upsert({
  authority_id:access.membership.authority_id,user_id:user.id,category:"case_assignment",
  in_app_enabled:formData.get("enabled")==="on",updated_at:new Date().toISOString()
 },{onConflict:"authority_id,user_id,category"});
 if(error){console.error("Official notification preference save failed:",error.code);redirect("/official/notifications/preferences?status=error");}
 revalidatePath("/official/notifications");revalidatePath("/official/notifications/preferences");revalidatePath("/official");
 redirect("/official/notifications/preferences?status=saved");
}
export async function saveOfficialChannelConsent(formData:FormData){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||!("membership" in access))redirect("/official-access?error=unauthorised");
 const channel=String(formData.get("channel")??"");
 const granted=formData.get("granted")==="true";
 if(channel!=="email"&&channel!=="sms")redirect("/official/notifications/preferences?status=consent-error");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/official-access");
 const verified=channel==="email"?Boolean(user.email&&user.email_confirmed_at):Boolean(user.phone&&user.phone_confirmed_at);
 if(granted&&formData.get("consent_acknowledged")!=="on")redirect("/official/notifications/preferences?status=consent-error");
 if(granted&&!verified)redirect("/official/notifications/preferences?status=unverified");
 const {error}=await supabase.schema("makgotla").rpc("set_official_notification_channel_consent",{
  p_authority_id:access.membership.authority_id,p_channel:channel,p_granted:granted,p_terms_version:"2027-01-v1"
 });
 if(error){console.error("Official channel consent update failed:",error.code);redirect("/official/notifications/preferences?status=consent-error");}
 revalidatePath("/official/notifications/preferences");
 redirect("/official/notifications/preferences?status=consent-saved");
}

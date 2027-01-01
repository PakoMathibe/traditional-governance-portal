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

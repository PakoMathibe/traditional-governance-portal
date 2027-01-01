"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createAdminClient } from "@/lib/supabase/admin";

const PAGE="/official/platform/notification-operations";

export async function updateNotificationWorkerControl(formData:FormData) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised_platform") redirect("/official?error=unauthorised");
 const action=String(formData.get("action")??"");
 if(!["pause","resume","enable","disable","configure"].includes(action)) redirect(`${PAGE}?status=error`);
 const parse=(value:FormDataEntryValue|null)=>typeof value==="string"&&/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))?Number(value):null;
 let batchSize:number|null=null,interval:number|null=null;
 if(action==="configure"){
  batchSize=parse(formData.get("batch_size"));interval=parse(formData.get("min_interval_seconds"));
  if(batchSize===null||batchSize<1||batchSize>10||interval===null||interval<900||interval>86400) redirect(`${PAGE}?status=error`);
 }
 try{
  const {error}=await createAdminClient().schema("makgotla").rpc("set_official_notification_worker_control",{
   p_action:action,p_batch_size:batchSize,p_min_interval_seconds:interval,
   p_actor_user_id:access.user.id,p_actor_source:"platform_admin"
  });
  if(error){console.error("Platform notification worker control failed:",error.message);redirect(`${PAGE}?status=error`);}
 }catch(error){
  if(error&&typeof error==="object"&&"digest" in error) throw error;
  console.error("Platform notification worker control is unavailable.");
  redirect(`${PAGE}?status=error`);
 }
 revalidatePath(PAGE);
 redirect(`${PAGE}?status=updated`);
}

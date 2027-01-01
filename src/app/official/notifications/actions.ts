"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function markOfficialNotificationRead(formData:FormData){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||!("membership" in access))redirect("/official-access?error=unauthorised");
 const id=String(formData.get("id")??"").trim(),source=String(formData.get("source")??"");
 if(!uuid.test(id)||!["case_assignment","governance_workflow"].includes(source))redirect("/official/notifications?status=error");
 const db=(await createClient()).schema("makgotla");
 const {data,error}=await db.rpc("mark_official_notification_read",{p_source:source,p_id:id});
 if(error||!data)redirect("/official/notifications?status=error");
 revalidatePath("/official/notifications");revalidatePath("/official");
 redirect("/official/notifications?status=updated");
}
export async function markAllOfficialNotificationsRead(){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||!("membership" in access))redirect("/official-access?error=unauthorised");
 const db=(await createClient()).schema("makgotla");
 const {error}=await db.rpc("mark_all_official_notifications_read");
 if(error)redirect("/official/notifications?status=error");
 revalidatePath("/official/notifications");revalidatePath("/official");
 redirect("/official/notifications?status=updated");
}

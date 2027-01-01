"use server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
export async function sendReminders(form:FormData){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const id=String(form.get("edition")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution");
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").rpc("send_meeting_pack_reminders",{p_publication:id});
 revalidatePath("/official/meetings/pack/distribution/follow-up");
 redirect("/official/meetings/pack/distribution/follow-up?edition="+id+"&status="+(error?"failed":"sent")+"&count="+(typeof data==="number"?data:0));
}

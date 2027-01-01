"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
export async function markAssignmentRead(f:FormData){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||!("membership" in a))redirect("/official-access?error=unauthorised");
 const id=String(f.get("id")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution/escalation/inbox");
 const db=(await createClient()).schema("makgotla");
 await db.rpc("mark_pack_escalation_case_notification_read",{p_id:id});
 revalidatePath("/official/meetings/pack/distribution/escalation/inbox");
 redirect("/official/meetings/pack/distribution/escalation/inbox");
}
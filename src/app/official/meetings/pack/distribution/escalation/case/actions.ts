"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
const path="/official/meetings/pack/distribution/escalation/case";
export async function saveCase(f:FormData){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const id=String(f.get("edition")??""),assignee=String(f.get("assignee")??"").trim(),expected=String(f.get("expected")??"");
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(id))redirect("/official/meetings/pack/distribution");
 if(assignee&&!uuid.test(assignee))redirect(path+"?edition="+id+"&status=failed");
 const db=(await createClient()).schema("makgotla");
 const {error}=await db.rpc("save_pack_escalation_case",{p_publication:id,p_status:String(f.get("status")??""),p_assignee:assignee||null,p_note:String(f.get("note")??""),p_expected:expected||null});
 revalidatePath(path);redirect(path+"?edition="+id+"&status="+(error?"failed":"ok"));
}
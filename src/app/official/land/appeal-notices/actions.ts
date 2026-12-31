"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function issueHearingNotices(form:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const id=String(form.get("id")??"");if(!uuid.test(id))redirect("/official/land/appeal-notices?status=invalid");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("issue_appeal_hearing_notices",{p_hearing_id:id});
 if(error)redirect("/official/land/appeal-notices?status=failed");
 revalidatePath("/official/land/appeal-notices");revalidatePath("/official/land/appeal-hearings");redirect("/official/land/appeal-notices?status=saved");
}
export async function recordNoticeService(form:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const id=String(form.get("id")??""),result=String(form.get("result")??""),reference=String(form.get("reference")??"").trim();
 if(!uuid.test(id)||!["served","failed"].includes(result)||reference.length<3||reference.length>1000)redirect("/official/land/appeal-notices?status=invalid");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("record_appeal_notice_service",{p_notice_id:id,p_status:result,p_proof_reference:result==="served"?reference:"",p_failure_reason:result==="failed"?reference:null});
 if(error)redirect("/official/land/appeal-notices?status=failed");
 revalidatePath("/official/land/appeal-notices");revalidatePath("/official/land/appeal-hearings");redirect("/official/land/appeal-notices?status=saved");
}
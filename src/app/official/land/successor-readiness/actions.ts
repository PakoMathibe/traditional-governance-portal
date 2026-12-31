"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

export async function successorReviewAction(form: FormData) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const value=(key:string)=>String(form.get(key)??"").trim();
 const id=value("id"), mode=value("mode");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) redirect("/official/land/successor-readiness?status=error");
 const result=mode==="submit"
 ? await db.schema("makgotla").rpc("submit_successor_evidence",{v:id,evidence:value("evidence"),relationship:value("relationship"),eligibility:value("eligibility")})
 : mode==="decide"
 ? await db.schema("makgotla").rpc("decide_successor_evidence",{v:id,outcome:value("outcome"),reason:value("reason")})
 : {error:true};
 revalidatePath("/official/land/successor-readiness");
 redirect("/official/land/successor-readiness?status="+(result.error?"error":"saved"));
}

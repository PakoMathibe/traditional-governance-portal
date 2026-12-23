"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function saveDecision(form:FormData){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const h=String(form.get("hearingId")??"");
 const f=String(form.get("finding")??"").trim(), d=String(form.get("decision")??"").trim(), r=String(form.get("reasons")??"").trim();
 const e=form.getAll("evidence").map(String);
 const publish=form.get("publish")==="yes";
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(h)||e.some(x=>!uuid.test(x))||[f,d,r].some(x=>x.length<2||x.length>4000))redirect("/official/land/decisions?status=invalid");
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("save_succession_decision",{h,f,d,r,e,publish});
 if(error){console.error("Decision save failed",error.code);redirect("/official/land/decisions?status=failed");}
 revalidatePath("/official/land/decisions");
 revalidatePath("/community/services/succession-inbox");
 redirect("/official/land/decisions?status="+(publish?"published":"saved"));
}

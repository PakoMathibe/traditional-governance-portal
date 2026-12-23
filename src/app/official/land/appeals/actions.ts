"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function decideAppeal(form:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const v=String(form.get("id")??""),o=String(form.get("outcome")??""),r=String(form.get("reasons")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["upheld","amended","reversed","referred_back"].includes(o)||r.length<10||r.length>4000)redirect("/official/land/appeals?status=invalid");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("decide_succession_appeal",{v,o,r});
 if(error)redirect("/official/land/appeals?status=failed");
 revalidatePath("/official/land/appeals");revalidatePath("/community/services/succession-appeals");revalidatePath("/community/services/succession-inbox");
 redirect("/official/land/appeals?status=decided");
}
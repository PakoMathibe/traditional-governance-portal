"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function familyAction(form: FormData) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const s=(k:string)=>String(form.get(k)??"");
 const result=s("action")==="nominate"
 ? await db.schema("makgotla").rpc("nominate_succession_family",{v:s("appeal"),p:s("person"),rel:s("relationship"),evidence:s("evidence")})
 : await db.schema("makgotla").rpc("review_succession_family",{v:s("id"),decision:s("action"),note:s("note")});
 revalidatePath("/official/land/family-register");
 redirect("/official/land/family-register?status="+(result.error?"error":"saved"));
}

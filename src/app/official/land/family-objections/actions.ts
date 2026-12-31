"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function objectionReviewAction(form:FormData) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("review_succession_family_objection",{
  p_response_id:String(form.get("response_id")??""),
  p_decision:String(form.get("decision")??""),
  p_note:String(form.get("note")??"")
 });
 revalidatePath("/official/land/family-objections");
 revalidatePath("/official/land/family-register");
 redirect("/official/land/family-objections?status="+(error?"error":"saved"));
}

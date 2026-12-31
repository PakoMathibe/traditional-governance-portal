"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function inviteAction(form:FormData){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("invite_successor",{v:String(form.get("id")??""),due_at:String(form.get("deadline")??"")+"Z",note:String(form.get("note")??"")});
 revalidatePath("/official/land/successor-participation");
 redirect("/official/land/successor-participation?status="+(error?"error":"saved"));
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function executionAction(form:FormData){
 const db=await createClient(),v=String(form.get("id")??""),note=String(form.get("note")??"");
 const mode=form.get("mode");
 if(mode!=="propose"&&mode!=="approve") redirect("/official/land/appeal-execution?status=error");
 const {error}=mode==="propose"
 ?await db.schema("makgotla").rpc("propose_appeal_execution",{v,action:String(form.get("action")??""),note})
 :await db.schema("makgotla").rpc("approve_appeal_execution",{v,note});
 revalidatePath("/official/land/appeal-execution");
 redirect("/official/land/appeal-execution?status="+(error?"error":"saved"));
}

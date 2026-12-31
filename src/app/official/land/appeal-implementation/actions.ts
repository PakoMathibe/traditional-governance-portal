"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function implementationAction(form:FormData){
 const db=await createClient();
 const v=String(form.get("id")??""),n=String(form.get("note")??"");
 const {error}=form.get("mode")==="plan"
 ?await db.schema("makgotla").rpc("plan_appeal_implementation",{v,n})
 :await db.schema("makgotla").rpc("record_appeal_implementation",{v,n});
 revalidatePath("/official/land/appeal-implementation");
 redirect("/official/land/appeal-implementation?status="+(error?"error":"saved"));
}

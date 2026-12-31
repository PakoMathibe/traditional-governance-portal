"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function receiptAction(form:FormData){
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("execute_appeal_non_mutating",{v:String(form.get("id")??""),n:String(form.get("note")??"")});
 revalidatePath("/official/land/appeal-execution");
 redirect("/official/land/appeal-execution?status="+(error?"error":"saved"));
}

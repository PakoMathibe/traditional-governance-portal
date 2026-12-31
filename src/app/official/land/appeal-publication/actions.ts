"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function publishDecision(form:FormData){
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("publish_appeal_decision",{v:String(form.get("id")??""),n:String(form.get("note")??"")});
 revalidatePath("/official/land/appeal-publication");
 redirect("/official/land/appeal-publication?status="+(error?"error":"published"));
}

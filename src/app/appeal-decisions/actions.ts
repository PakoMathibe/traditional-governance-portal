"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function acknowledgeDecision(form:FormData){
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("acknowledge_appeal_decision",{v:String(form.get("id")??"")});
 revalidatePath("/appeal-decisions");
 redirect("/appeal-decisions?status="+(error?"error":"acknowledged"));
}

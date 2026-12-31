"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function familyResponseAction(form:FormData) {
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user) redirect("/login");
 const {error}=await db.schema("makgotla").rpc("submit_succession_family_response",{
  p_participant_id:String(form.get("participant_id")??""),
  p_response:String(form.get("response")??""),
  p_statement:String(form.get("statement")??""),
  p_evidence_reference:String(form.get("evidence_reference")??"")
 });
 revalidatePath("/family-succession-invitations");
 redirect("/family-succession-invitations?status="+(error?"error":"saved"));
}

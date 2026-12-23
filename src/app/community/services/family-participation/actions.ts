"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function submitFamilyResponse(form:FormData){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const id=String(form.get("participantId")??"");
 const response=String(form.get("response")??"");
 const statement=String(form.get("statement")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!["consents","objects","no_position","not_applicable"].includes(response)||statement.length<2||statement.length>4000)redirect("/community/services/family-participation?status=failed");
 const {error}=await db.schema("makgotla").rpc("submit_family_response",{p_id:id,p_response:response,p_statement:statement});
 if(error)redirect("/community/services/family-participation?status=failed");
 redirect("/community/services/family-participation?status=submitted");
}

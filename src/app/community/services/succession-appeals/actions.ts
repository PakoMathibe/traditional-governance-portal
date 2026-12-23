"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function submitAppeal(form:FormData){
 const db=await createClient(); const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const d=String(form.get("decision")??""),p=String(form.get("person")??""),g=String(form.get("grounds")??"").trim(),e=String(form.get("evidence")??"").trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(d)||!uuid.test(p)||g.length<10||g.length>4000||e.length>4000)redirect("/community/services/succession-appeals?status=invalid");
 const {error}=await db.schema("makgotla").rpc("submit_succession_appeal",{d,p,g,e});
 if(error)redirect("/community/services/succession-appeals?status=failed");
 revalidatePath("/community/services/succession-appeals"); redirect("/community/services/succession-appeals?status=submitted");
}
export async function respondToHearing(form:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const v=String(form.get("appeal")??""),answer=String(form.get("answer")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["accepted","declined"].includes(answer))redirect("/community/services/succession-appeals?status=failed");
 const {error}=await db.schema("makgotla").rpc("respond_appeal_hearing",{v,answer});
 if(error)redirect("/community/services/succession-appeals?status=failed");
 revalidatePath("/community/services/succession-appeals");revalidatePath("/official/land/appeal-hearings");redirect("/community/services/succession-appeals?status=response");
}

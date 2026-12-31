"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function acknowledgeNotice(formData:FormData){
 const id=String(formData.get("id")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/community/services/succession-inbox");
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {error}=await db.schema("makgotla").from("succession_notifications")
 .update({read_at:new Date().toISOString()}).eq("id",id).is("read_at",null);
 if(error)console.error("Notification acknowledgement failed",error.code);
 revalidatePath("/community/services/succession-inbox");
 redirect("/community/services/succession-inbox");
}

export async function acknowledgeAppealDecision(formData:FormData){
 const id=String(formData.get("id")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/community/services/succession-inbox");
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {error}=await db.schema("makgotla").rpc("acknowledge_appeal_decision",{v:id});
 if(error)console.error("Appeal acknowledgement failed",error.code);
 revalidatePath("/community/services/succession-inbox");redirect("/community/services/succession-inbox");
}

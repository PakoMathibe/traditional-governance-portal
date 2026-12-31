"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function respondAction(form:FormData){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {error}=await db.schema("makgotla").rpc("respond_successor_invitation",{v:String(form.get("id")??""),answer:String(form.get("answer")??""),note:String(form.get("note")??"")});
 revalidatePath("/successor-invitations");
 redirect("/successor-invitations?status="+(error?"error":"saved"));
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function respond(form:FormData) {
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user) redirect("/login");
  const id=String(form.get("id")??""), response=String(form.get("response")??"");
  if(!/^[0-9a-f-]{36}$/i.test(id)||!["accepted","declined","tentative"].includes(response)) redirect("/community/calendar?status=invalid");
  const {error}=await db.schema("makgotla").rpc("respond_meeting_invitation",{p_id:id,p_response:response});
  if(error) redirect("/community/calendar?status=error");
  revalidatePath("/community/calendar"); revalidatePath("/official/meetings");
  redirect("/community/calendar?status=saved");
}

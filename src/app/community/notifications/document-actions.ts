"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
export async function markDocumentNotificationRead(form:FormData){
 const id=String(form.get("id")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/community/notifications?status=error");
 const db=await createClient();const {data,error}=await db.schema("makgotla").rpc("read_document_notification",{p_id:id});
 if(error||!data)redirect("/community/notifications?status=error");
 revalidatePath("/community/notifications");redirect("/community/notifications?status=read");
}
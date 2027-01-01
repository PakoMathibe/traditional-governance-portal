"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function record(form:FormData,eventType:"receipt_acknowledged"|"document_acknowledged"){
 const publicationId=String(form.get("publicationId")??""),documentId=String(form.get("documentId")??"");
 if(!uuid.test(publicationId)||(eventType==="document_acknowledged"&&!uuid.test(documentId)))redirect("/community/calendar");
 const db=await createClient(),{data:{user},error:authError}=await db.auth.getUser();if(authError||!user)redirect("/login");
 const {data:recipient,error}=await db.schema("makgotla").from("governance_meeting_pack_publication_recipients").select("authority_id,meeting_id,publication_id,person_id").eq("publication_id",publicationId).limit(1).maybeSingle();
 if(error||!recipient)redirect("/community/calendar");
 const payload={authority_id:recipient.authority_id,meeting_id:recipient.meeting_id,publication_id:publicationId,publication_document_id:eventType==="document_acknowledged"?documentId:null,person_id:recipient.person_id,actor_user_id:user.id,event_type:eventType};
 const {error:insertError}=await db.schema("makgotla").from("governance_meeting_pack_acknowledgement_events").insert(payload);
 if(insertError&&insertError.code!=="23505")redirect("/community/calendar/pack/"+publicationId+"?status=error");
 revalidatePath("/community/calendar/pack/"+publicationId);
 redirect("/community/calendar/pack/"+publicationId+"?status=recorded");
}
export async function acknowledgeMeetingPackReceipt(form:FormData){return record(form,"receipt_acknowledged")}
export async function acknowledgeMeetingPackDocument(form:FormData){return record(form,"document_acknowledged")}

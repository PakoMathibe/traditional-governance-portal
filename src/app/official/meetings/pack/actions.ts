"use server";
import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";import {createClient} from "@/lib/supabase/server";import {verifyOfficialAccess} from "@/lib/auth/official-access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function go(meeting:string,status:string):never{redirect("/official/meetings/pack?meeting="+encodeURIComponent(meeting)+"&status="+status)}
export async function attachMeetingPackDocument(form:FormData){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const meeting=String(form.get("meetingId")??""),item=String(form.get("agendaItemId")??"").trim(),document=String(form.get("documentId")??"");
 if(!uuid.test(meeting)||!uuid.test(document)||(item&&!uuid.test(item)))go(meeting,"invalid");
 const db=await createClient(),authority=a.membership.authority_id;
 const {data:m,error:me}=await db.schema("makgotla").from("governance_meetings").select("id,meeting_status").eq("id",meeting).eq("authority_id",authority).maybeSingle();
 if(me||!m||!["scheduled","held"].includes(m.meeting_status))go(meeting,"invalid");
 if(item){const {data:i,error}=await db.schema("makgotla").from("governance_meeting_agenda_items").select("id").eq("id",item).eq("meeting_id",meeting).eq("authority_id",authority).maybeSingle();if(error||!i)go(meeting,"invalid");}
 const {data:d,error:de}=await db.schema("makgotla").from("governance_documents").select("id,title,category,document_status,version_number").eq("id",document).eq("authority_id",authority).maybeSingle();
 if(de||!d||!["approved","published"].includes(d.document_status))go(meeting,"unavailable");
 const {data:v,error:ve}=await db.schema("makgotla").from("governance_document_versions").select("storage_path,original_file_name,mime_type,size_bytes").eq("document_id",d.id).eq("authority_id",authority).eq("version_number",d.version_number).maybeSingle();
 if(ve||!v)go(meeting,"unavailable");
 const {error}=await db.schema("makgotla").from("governance_meeting_pack_documents").insert({authority_id:authority,meeting_id:meeting,agenda_item_id:item||null,document_id:d.id,version_number:d.version_number,document_title:d.title,document_category:d.category,original_file_name:v.original_file_name,mime_type:v.mime_type,size_bytes:v.size_bytes,storage_path:v.storage_path,acknowledgement_required:form.get("acknowledgementRequired")==="on",attached_by:a.user.id});
 if(error)go(meeting,error.code==="23505"?"duplicate":"error");revalidatePath("/official/meetings/pack");go(meeting,"attached");
}
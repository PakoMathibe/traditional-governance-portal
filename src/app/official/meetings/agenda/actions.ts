"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function go(meeting:string,status:string):never{redirect("/official/meetings/agenda?meeting="+encodeURIComponent(meeting)+"&status="+status)}
async function admin(){const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");return a}
export async function createAgendaItem(form:FormData){
 const a=await admin(),meetingId=String(form.get("meetingId")??""),title=String(form.get("title")??"").trim(),type=String(form.get("itemType")??"discussion"),lead=String(form.get("leadName")??"").trim(),minutesText=String(form.get("allocatedMinutes")??"").trim();
 const allowed=["opening","administrative","approval","discussion","presentation","report","other"];
 const minutes=minutesText?Number(minutesText):null;
 if(!uuid.test(meetingId)||title.length<2||title.length>240||!allowed.includes(type)||lead.length>180||(minutes!==null&&(!Number.isInteger(minutes)||minutes<1||minutes>600)))go(meetingId,"invalid");
 const db=await createClient(),authority=a.membership.authority_id;
 const {data:m,error:me}=await db.schema("makgotla").from("governance_meetings").select("id,meeting_status").eq("id",meetingId).eq("authority_id",authority).maybeSingle();
 if(me||!m||m.meeting_status!=="scheduled")go(meetingId,"error");
 const {data:last,error:le}=await db.schema("makgotla").from("governance_meeting_agenda_items").select("item_number").eq("authority_id",authority).eq("meeting_id",meetingId).order("item_number",{ascending:false}).limit(1);
 if(le)go(meetingId,"error");
 const next=(last?.[0]?.item_number??0)+1;if(next>500)go(meetingId,"limit");
 const {error}=await db.schema("makgotla").from("governance_meeting_agenda_items").insert({authority_id:authority,meeting_id:meetingId,item_number:next,title,item_type:type,lead_name:lead||null,allocated_minutes:minutes,created_by:a.user.id});
 if(error)go(meetingId,error.code==="23505"?"retry":"error");
 revalidatePath("/official/meetings/agenda");revalidatePath("/official/meetings");go(meetingId,"item_created");
}
export async function recordAgendaOutcome(form:FormData){
 const a=await admin(),meetingId=String(form.get("meetingId")??""),itemId=String(form.get("itemId")??""),status=String(form.get("itemStatus")??""),summary=String(form.get("discussionSummary")??"").trim(),decision=String(form.get("decisionText")??"").trim();
 if(!uuid.test(meetingId)||!uuid.test(itemId)||!["discussed","deferred","noted"].includes(status)||summary.length>8000||decision.length>8000||(status==="discussed"&&!summary&&!decision)||(status==="deferred"&&!summary))go(meetingId,"invalid");
 const db=await createClient(),authority=a.membership.authority_id;
 const {data:m,error:me}=await db.schema("makgotla").from("governance_meetings").select("id").eq("id",meetingId).eq("authority_id",authority).eq("meeting_status","held").maybeSingle();
 if(me||!m)go(meetingId,"error");
 const {data,error}=await db.schema("makgotla").from("governance_meeting_agenda_items").update({item_status:status,discussion_summary:summary||null,decision_text:decision||null,updated_by:a.user.id,updated_at:new Date().toISOString()})
  .eq("id",itemId).eq("meeting_id",meetingId).eq("authority_id",authority).select("id");
 if(error||!data?.length)go(meetingId,"error");
 revalidatePath("/official/meetings/agenda");revalidatePath("/official/meetings/minutes");go(meetingId,"outcome_saved");
}

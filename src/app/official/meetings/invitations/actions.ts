"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";
export async function invite(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const meeting=String(form.get("meeting")??""), person=String(form.get("person")??"");
 if(!/^[0-9a-f-]{36}$/i.test(meeting)||!/^[0-9a-f-]{36}$/i.test(person)) redirect("/official/meetings/invitations?status=error");
 const db=await createClient();
 const {error}=await db.schema("makgotla").rpc("invite_meeting_person",{p_meeting:meeting,p_person:person});
 if(error) redirect("/official/meetings/invitations?status=error");
 revalidatePath("/official/meetings/invitations"); revalidatePath("/community/calendar");
 redirect("/official/meetings/invitations?status=saved");
}

export async function configureMeetingRsvp(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const meetingId=String(form.get("meetingId")??"");
 const deadlineText=String(form.get("deadline")??"").trim();
 const remindersEnabled=form.get("remindersEnabled")==="on";
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 const datePattern=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
 if(!uuid.test(meetingId)||(deadlineText&&!datePattern.test(deadlineText))||(remindersEnabled&&!deadlineText)) redirect("/official/meetings/invitations?status=invalid");
 const db=await createClient();
 const {data:meeting,error:meetingError}=await db.schema("makgotla").from("governance_meetings")
  .select("id,starts_at,meeting_status").eq("id",meetingId).eq("authority_id",a.membership.authority_id).eq("meeting_status","scheduled").maybeSingle();
 if(meetingError||!meeting) redirect("/official/meetings/invitations?status=error");
 let deadlineIso:string|null=null;
 if(deadlineText) {
  const deadline=new Date(deadlineText+":00+02:00");
  if(!Number.isFinite(deadline.getTime())||deadline.getTime()<=Date.now()||deadline.getTime()>=new Date(meeting.starts_at).getTime()) redirect("/official/meetings/invitations?status=invalid");
  deadlineIso=deadline.toISOString();
 }
 const {data,error}=await db.schema("makgotla").from("governance_meetings")
  .update({rsvp_deadline_at:deadlineIso,rsvp_reminders_enabled:remindersEnabled,updated_at:new Date().toISOString()})
  .eq("id",meetingId).eq("authority_id",a.membership.authority_id).eq("meeting_status","scheduled").select("id");
 if(error||!data?.length) redirect("/official/meetings/invitations?status=error");
 revalidatePath("/official/meetings/invitations");
 revalidatePath("/official/meetings");
 redirect("/official/meetings/invitations?status=rsvp_saved");
}

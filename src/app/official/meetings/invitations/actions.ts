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

export async function addMeetingRsvpOrganiser(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const meetingId=String(form.get("meetingId")??""),personId=String(form.get("personId")??"");
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(!uuid.test(meetingId)||!uuid.test(personId)) redirect("/official/meetings/invitations?status=invalid");
 const db=await createClient();
 const {data:meeting,error:meetingError}=await db.schema("makgotla").from("governance_meetings").select("id")
  .eq("id",meetingId).eq("authority_id",a.membership.authority_id).maybeSingle();
 if(meetingError||!meeting) redirect("/official/meetings/invitations?status=error");
 const {data:person,error:personError}=await db.schema("makgotla").from("people").select("id")
  .eq("id",personId).eq("authority_id",a.membership.authority_id).eq("person_status","active").maybeSingle();
 const {data:link,error:linkError}=await db.schema("makgotla").from("person_account_links").select("id")
  .eq("person_id",personId).eq("authority_id",a.membership.authority_id).eq("link_type","self").eq("verification_status","verified").limit(1).maybeSingle();
 if(personError||linkError||!person||!link) redirect("/official/meetings/invitations?status=invalid");
 const {error}=await db.schema("makgotla").from("governance_meeting_rsvp_organisers")
  .insert({authority_id:a.membership.authority_id,meeting_id:meetingId,person_id:personId});
 if(error&&error.code!=="23505") redirect("/official/meetings/invitations?status=error");
 revalidatePath("/official/meetings/invitations");
 redirect("/official/meetings/invitations?status=organiser_saved");
}

export async function removeMeetingRsvpOrganiser(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const organiserId=String(form.get("organiserId")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organiserId)) redirect("/official/meetings/invitations?status=invalid");
 const db=await createClient();
 const {error}=await db.schema("makgotla").from("governance_meeting_rsvp_organisers").delete()
  .eq("id",organiserId).eq("authority_id",a.membership.authority_id);
 if(error) redirect("/official/meetings/invitations?status=error");
 revalidatePath("/official/meetings/invitations");
 redirect("/official/meetings/invitations?status=organiser_removed");
}

export async function recordMeetingRsvpFollowUp(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const invitationId=String(form.get("invitationId")??""),meetingId=String(form.get("meetingId")??"");
 const followUpType=String(form.get("followUpType")??""),note=String(form.get("note")??"").trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(!uuid.test(invitationId)||!uuid.test(meetingId)||!["manual_reminder","phone_call","email","in_person","other"].includes(followUpType)||note.length<3||note.length>2000) redirect("/official/meetings/invitations?status=invalid");
 const db=await createClient();
 const {data:invitation,error:invitationError}=await db.schema("makgotla").from("meeting_invitations").select("id")
  .eq("id",invitationId).eq("meeting_id",meetingId).eq("authority_id",a.membership.authority_id).eq("response","pending").maybeSingle();
 if(invitationError||!invitation) redirect("/official/meetings/invitations?status=error");
 const {error}=await db.schema("makgotla").from("meeting_rsvp_followups").insert({
  authority_id:a.membership.authority_id,meeting_id:meetingId,invitation_id:invitationId,follow_up_type:followUpType,note
 });
 if(error) redirect("/official/meetings/invitations?status=error");
 revalidatePath("/official/meetings/invitations");
 redirect("/official/meetings/invitations?status=followup_saved");
}

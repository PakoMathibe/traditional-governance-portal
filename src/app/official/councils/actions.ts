"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(status:string):never { redirect(`/official/councils?status=${status}`); }
function dateOnly(value:string){ if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(`${value}T00:00:00Z`);return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value; }
function dateTime(value:string){const d=new Date(value);return value.length>=16&&!Number.isNaN(d.getTime());}
async function requireAdmin(){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 return access;
}

export async function createGovernanceBody(formData:FormData){
 const access=await requireAdmin();
 const code=String(formData.get("code")??"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
 const name=String(formData.get("name")??"").trim(),type=String(formData.get("bodyType")??"");
 const parent=String(formData.get("parentBodyId")??""),unit=String(formData.get("unitId")??"");
 const mandate=String(formData.get("mandate")??"").trim();
 if(!/^[a-z][a-z0-9_]{1,63}$/.test(code)||name.length<2||name.length>160||!["traditional_council","committee","subcommittee"].includes(type)||(parent&&!uuidPattern.test(parent))||(unit&&!uuidPattern.test(unit))||mandate.length>4000)fail("invalid-body");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("governance_bodies").insert({
  authority_id:access.membership.authority_id,code,name,body_type:type,parent_body_id:parent||null,governance_unit_id:unit||null,mandate:mandate||null,body_status:"active",created_by:access.user.id
 });
 if(error){console.error("Governance body create failed",error.code);fail(error.code==="23505"?"duplicate-body":"invalid-body");}
 redirect("/official/councils?status=body-created");
}

export async function updateGovernanceBody(formData:FormData){
 const access=await requireAdmin(),id=String(formData.get("bodyId")??"");
 const name=String(formData.get("name")??"").trim(),mandate=String(formData.get("mandate")??"").trim();
 const status=String(formData.get("bodyStatus")??"");
 if(!uuidPattern.test(id)||name.length<2||name.length>160||mandate.length>4000||!["active","inactive","archived"].includes(status))fail("invalid-body");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("governance_bodies").update({name,mandate:mandate||null,body_status:status,updated_at:new Date().toISOString()}).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error)fail("unavailable");
 redirect("/official/councils?status=body-updated");
}

export async function createBodyMembership(formData:FormData){
 const access=await requireAdmin(),bodyId=String(formData.get("bodyId")??""),personId=String(formData.get("personId")??"");
 const officeAppointment=String(formData.get("officeAppointmentId")??"");
 const role=String(formData.get("bodyRole")??"").trim(),starts=String(formData.get("startsAt")??""),ends=String(formData.get("endsAt")??"");
 const basis=String(formData.get("basis")??"").trim(),reference=String(formData.get("reference")??"").trim(),notes=String(formData.get("notes")??"").trim();
 if(!uuidPattern.test(bodyId)||!uuidPattern.test(personId)||(officeAppointment&&!uuidPattern.test(officeAppointment))||role.length<2||role.length>120||!dateOnly(starts)||(ends&&(!dateOnly(ends)||ends<starts))||basis.length>500||reference.length>120||notes.length>2000)fail("invalid-membership");
 const supabase=await createClient();
 const [{data:body,error:bodyError},{data:person,error:personError}]=await Promise.all([
  supabase.schema("makgotla").from("governance_bodies").select("id,body_status").eq("id",bodyId).eq("authority_id",access.membership.authority_id).maybeSingle(),
  supabase.schema("makgotla").from("people").select("id,person_status").eq("id",personId).eq("authority_id",access.membership.authority_id).maybeSingle()
 ]);
 if(bodyError||personError)fail("unavailable");
 if(!body||body.body_status!=="active"||!person||person.person_status!=="active")fail("invalid-membership");
 const {error}=await supabase.schema("makgotla").from("governance_body_memberships").insert({
  authority_id:access.membership.authority_id,body_id:bodyId,person_id:personId,traditional_office_appointment_id:officeAppointment||null,
  body_role:role,membership_status:"pending",starts_at:starts,ends_at:ends||null,appointment_basis:basis||null,reference_number:reference||null,notes:notes||null,created_by:access.user.id
 });
 if(error){console.error("Governance body membership create failed",error.code);fail("invalid-membership");}
 redirect("/official/councils?status=membership-created");
}

export async function reviewBodyMembership(formData:FormData){
 const access=await requireAdmin(),id=String(formData.get("membershipId")??""),action=String(formData.get("reviewAction")??"");
 if(!uuidPattern.test(id)||!["verify","dispute","end","withdraw"].includes(action))fail("invalid-review");
 const supabase=await createClient();
 const {data:membership,error:lookupError}=await supabase.schema("makgotla").from("governance_body_memberships").select("id,membership_status,verified_at,starts_at").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!membership)fail("not-found");
 if(["ended","withdrawn"].includes(membership.membership_status))fail("closed-record");
 let update:Record<string,string|null>={};
 if(action==="verify"){if(membership.membership_status!=="pending")fail("invalid-state");update={membership_status:"active",verified_by:access.user.id,verified_at:new Date().toISOString()};}
 if(action==="dispute")update={membership_status:"disputed",verified_by:null,verified_at:null};
 if(action==="end"){const today=new Date().toISOString().slice(0,10);if(today<membership.starts_at)fail("invalid-state");update={membership_status:"ended",ends_at:today};}
 if(action==="withdraw"){if(membership.membership_status!=="pending")fail("invalid-state");update={membership_status:"withdrawn"};}
 const {error}=await supabase.schema("makgotla").from("governance_body_memberships").update(update).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error)fail("unavailable");
 const resultStatus=action==="verify"?"verified":action==="dispute"?"disputed":action==="end"?"ended":"withdrawn";\n redirect(`/official/councils?status=membership-${resultStatus}`);
}

export async function createGovernanceMeeting(formData:FormData){
 const access=await requireAdmin(),bodyId=String(formData.get("bodyId")??"");
 const title=String(formData.get("title")??"").trim(),type=String(formData.get("meetingType")??"ordinary");
 const starts=String(formData.get("startsAt")??""),ends=String(formData.get("endsAt")??"");
 const venue=String(formData.get("venue")??"").trim(),agenda=String(formData.get("agenda")??"").trim(),quorum=Number(formData.get("quorumRequired")??0);
 const number=String(formData.get("meetingNumber")??"").trim();
 if(!uuidPattern.test(bodyId)||title.length<2||title.length>180||!["ordinary","special","annual","emergency","other"].includes(type)||!dateTime(starts)||(ends&&(!dateTime(ends)||new Date(ends)<new Date(starts)))||venue.length>240||agenda.length>10000||number.length>80||!Number.isInteger(quorum)||quorum<0||quorum>10000)fail("invalid-meeting");
 const supabase=await createClient();
 const {data:body,error:bodyError}=await supabase.schema("makgotla").from("governance_bodies").select("id,body_status").eq("id",bodyId).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(bodyError)fail("unavailable");if(!body||body.body_status!=="active")fail("invalid-body");
 const {error}=await supabase.schema("makgotla").from("governance_meetings").insert({
  authority_id:access.membership.authority_id,body_id:bodyId,title,meeting_type:type,meeting_status:"scheduled",starts_at:new Date(starts + ":00+02:00").toISOString(),ends_at:ends?new Date(ends + ":00+02:00").toISOString():null,venue:venue||null,agenda:agenda||null,quorum_required:quorum,meeting_number:number||null,created_by:access.user.id
 });
 if(error)fail("invalid-meeting");
 redirect("/official/councils?status=meeting-created");
}

export async function updateGovernanceMeeting(formData:FormData){
 const access=await requireAdmin(),id=String(formData.get("meetingId")??""),status=String(formData.get("meetingStatus")??"");
 const minutes=String(formData.get("minutes")??"").trim();
 if(!uuidPattern.test(id)||!["scheduled","held","postponed","cancelled"].includes(status)||minutes.length>20000)fail("invalid-meeting");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("governance_meetings").update({meeting_status:status,minutes:minutes||null,updated_at:new Date().toISOString()}).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error)fail("unavailable");
 redirect("/official/councils?status=meeting-updated");
}

export async function recordMeetingAttendance(formData:FormData){
 const access=await requireAdmin(),meetingId=String(formData.get("meetingId")??""),membershipId=String(formData.get("membershipId")??"");
 const status=String(formData.get("attendanceStatus")??"present"),notes=String(formData.get("notes")??"").trim();
 if(!uuidPattern.test(meetingId)||!uuidPattern.test(membershipId)||!["present","apology","absent","excused"].includes(status)||notes.length>1000)fail("invalid-attendance");
 const supabase=await createClient();
 const [{data:meeting,error:meetingError},{data:membership,error:membershipError}]=await Promise.all([
  supabase.schema("makgotla").from("governance_meetings").select("id,body_id,meeting_status").eq("id",meetingId).eq("authority_id",access.membership.authority_id).maybeSingle(),
  supabase.schema("makgotla").from("governance_body_memberships").select("id,body_id,person_id,membership_status").eq("id",membershipId).eq("authority_id",access.membership.authority_id).maybeSingle()
 ]);
 if(meetingError||membershipError)fail("unavailable");
 if(!meeting||meeting.meeting_status==="cancelled"||!membership||membership.body_id!==meeting.body_id||!["active","ended"].includes(membership.membership_status))fail("invalid-attendance");
 const {error}=await supabase.schema("makgotla").from("governance_meeting_attendance").upsert({
  authority_id:access.membership.authority_id,body_id:meeting.body_id,meeting_id:meetingId,body_membership_id:membershipId,person_id:membership.person_id,attendance_status:status,notes:notes||null,recorded_by:access.user.id
 },{onConflict:"meeting_id,body_membership_id"});
 if(error)fail("invalid-attendance");
 redirect("/official/councils?status=attendance-recorded");
}

export async function createGovernanceResolution(formData:FormData){
 const access=await requireAdmin(),meetingId=String(formData.get("meetingId")??""),proposer=String(formData.get("proposerMembershipId")??"");
 const title=String(formData.get("title")??"").trim(),body=String(formData.get("resolutionText")??"").trim(),number=String(formData.get("resolutionNumber")??"").trim();
 if(!uuidPattern.test(meetingId)||(proposer&&!uuidPattern.test(proposer))||title.length<2||title.length>180||body.length<2||body.length>10000||number.length>80)fail("invalid-resolution");
 const supabase=await createClient();
 const {data:meeting,error:meetingError}=await supabase.schema("makgotla").from("governance_meetings").select("id,body_id,meeting_status").eq("id",meetingId).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(meetingError)fail("unavailable");if(!meeting||meeting.meeting_status!=="held")fail("meeting-not-held");
 const {error}=await supabase.schema("makgotla").from("governance_resolutions").insert({
  authority_id:access.membership.authority_id,body_id:meeting.body_id,meeting_id:meetingId,title,resolution_text:body,resolution_number:number||null,proposed_by_membership_id:proposer||null,resolution_status:"proposed",created_by:access.user.id
 });
 if(error)fail("invalid-resolution");
 redirect("/official/councils?status=resolution-created");
}

export async function decideGovernanceResolution(formData:FormData){
 const access=await requireAdmin(),id=String(formData.get("resolutionId")??""),status=String(formData.get("resolutionStatus")??""),notes=String(formData.get("decisionNotes")??"").trim();
 if(!uuidPattern.test(id)||!["approved","rejected","deferred","withdrawn"].includes(status)||notes.length>2000)fail("invalid-resolution");
 const supabase=await createClient();
 const {data:resolution,error:lookupError}=await supabase.schema("makgotla").from("governance_resolutions").select("id,resolution_status").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!resolution)fail("not-found");if(["approved","rejected","withdrawn"].includes(resolution.resolution_status))fail("closed-record");
 const {error}=await supabase.schema("makgotla").from("governance_resolutions").update({resolution_status:status,decided_at:["approved","rejected"].includes(status)?new Date().toISOString():null,decision_notes:notes||null,updated_at:new Date().toISOString()}).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error)fail("invalid-resolution");
 redirect("/official/councils?status=resolution-updated");
}

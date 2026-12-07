"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(status:string):never { redirect(`/official/resolutions?status=${status}`); }
async function requireAdmin(){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 return access;
}
function clean(value:FormDataEntryValue|null,max:number){return String(value??"").trim().slice(0,max);}

export async function createResolutionAction(formData:FormData){
 const access=await requireAdmin();
 const resolutionId=clean(formData.get("resolutionId"),64),bodyId=clean(formData.get("assignedBodyId"),64);
 const memberId=clean(formData.get("assignedMembershipId"),64);
 const title=clean(formData.get("title"),180),description=clean(formData.get("description"),10000);
 const dueDate=clean(formData.get("dueDate"),10),priority=clean(formData.get("priority"),20);
 const note=clean(formData.get("progressNote"),4000)||"Action assigned";
 if(!uuidPattern.test(resolutionId)||!uuidPattern.test(bodyId)||(memberId&&!uuidPattern.test(memberId))||title.length<2||(dueDate&&!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))||!["low","normal","high","urgent"].includes(priority))fail("invalid-action");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("governance_resolution_actions").insert({
  authority_id:access.membership.authority_id,resolution_id:resolutionId,assigned_body_id:bodyId,
  assigned_to_membership_id:memberId||null,title,description:description||null,due_date:dueDate||null,
  priority,action_status:"not_started",progress_percent:0,progress_note:note,created_by:access.user.id
 });
 if(error){console.error("Resolution action create failed",error.code);fail(error.code==="23503"?"invalid-assignee":"invalid-action");}
 redirect("/official/resolutions?status=action-created");
}

export async function recordResolutionActionUpdate(formData:FormData){
 const access=await requireAdmin(),id=clean(formData.get("actionId"),64);
 const status=clean(formData.get("actionStatus"),30),note=clean(formData.get("progressNote"),4000);
 const blocker=clean(formData.get("blocker"),2000),evidence=clean(formData.get("evidenceDescription"),2000);
 const evidenceReference=clean(formData.get("evidenceReference"),1000);
 const progress=Number(formData.get("progressPercent"));
 if(!uuidPattern.test(id)||!["not_started","in_progress","blocked","completed","cancelled"].includes(status)||!Number.isInteger(progress)||progress<0||progress>100||note.length<2)fail("invalid-update");
 if(status==="completed"&&progress!==100)fail("completion-needs-100");
 if(status==="blocked"&&!blocker)fail("blocker-required");
 const supabase=await createClient();
 const {data:action,error:lookupError}=await supabase.schema("makgotla").from("governance_resolution_actions").select("id,verified_at,action_status").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!action)fail("not-found");if(action.verified_at)fail("verified-immutable");
 const {error}=await supabase.schema("makgotla").from("governance_resolution_actions").update({
  action_status:status,progress_percent:status==="completed"?100:progress,progress_note:note,
  current_blocker:blocker||null,evidence_description:evidence||null,evidence_reference:evidenceReference||null,
  completion_notes:status==="completed"?note:null,updated_at:new Date().toISOString()
 }).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error){console.error("Resolution action update failed",error.code);fail("invalid-update");}
 redirect("/official/resolutions?status=update-recorded");
}

export async function verifyResolutionAction(formData:FormData){
 const access=await requireAdmin(),id=clean(formData.get("actionId"),64);
 const notes=clean(formData.get("verificationNotes"),2000);
 if(!uuidPattern.test(id))fail("invalid-verification");
 const supabase=await createClient();
 const {data:action,error:lookupError}=await supabase.schema("makgotla").from("governance_resolution_actions").select("id,action_status,progress_percent,verified_at").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!action)fail("not-found");
 if(action.action_status!=="completed"||action.progress_percent!==100||action.verified_at)fail("not-ready-for-verification");
 const {error}=await supabase.schema("makgotla").from("governance_resolution_actions").update({
  verified_by:access.user.id,verified_at:new Date().toISOString(),verification_notes:notes||null,updated_at:new Date().toISOString()
 }).eq("id",id).eq("authority_id",access.membership.authority_id);
 if(error)fail("invalid-verification");
 redirect("/official/resolutions?status=action-verified");
}

"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean=(v:FormDataEntryValue|null,n:number)=>String(v??"").trim().slice(0,n);
function fail(s:string):never{redirect("/official/my-work?status="+s);}
export async function updateMyWorkAction(form:FormData){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="governance_official")redirect("/official?error=unauthorised");
 const id=clean(form.get("actionId"),64),status=clean(form.get("actionStatus"),30),note=clean(form.get("progressNote"),4000);
 const progress=Number(form.get("progressPercent")),blocker=clean(form.get("blocker"),2000);
 const evidence=clean(form.get("evidenceDescription"),2000),reference=clean(form.get("evidenceReference"),1000);
 if(!uuid.test(id)||!["not_started","in_progress","blocked","completed"].includes(status)||!Number.isInteger(progress)||progress<0||progress>100||note.length<2||(status==="completed"&&progress!==100)||(status==="blocked"&&!blocker))fail("invalid");
 const db=await createClient(),authority=a.membership.authority_id;
 const {data:links,error:linkError}=await db.schema("makgotla").from("person_account_links").select("person_id").eq("authority_id",authority).eq("user_id",a.user.id).eq("link_type","self").eq("verification_status","verified").limit(10);
 if(linkError||!links?.length)fail("notfound");
 const personIds=[...new Set(links.map(x=>x.person_id))];
 const {data:members,error:memberError}=await db.schema("makgotla").from("governance_body_memberships").select("id").eq("authority_id",authority).eq("membership_status","active").not("verified_at","is",null).in("person_id",personIds).limit(500);
 if(memberError||!members?.length)fail("notfound");
 const memberIds=members.map(x=>x.id);
 const {data:task,error:taskError}=await db.schema("makgotla").from("governance_resolution_actions").select("id,verified_at").eq("id",id).eq("authority_id",authority).in("assigned_to_membership_id",memberIds).maybeSingle();
 if(taskError)fail("unavailable");if(!task)fail("notfound");if(task.verified_at)fail("locked");
 const now=new Date().toISOString();
 const {error:updateError}=await db.schema("makgotla").from("governance_resolution_actions").update({action_status:status,progress_percent:status==="completed"?100:progress,progress_note:note,current_blocker:blocker||null,evidence_description:evidence||null,evidence_reference:reference||null,completion_notes:status==="completed"?note:null,completed_at:status==="completed"?now:null,updated_at:now}).eq("id",id).eq("authority_id",authority).in("assigned_to_membership_id",memberIds);
 if(updateError)fail("invalid");
 const {error:historyError}=await db.schema("makgotla").from("governance_resolution_action_updates").insert({authority_id:authority,action_id:id,progress_percent:status==="completed"?100:progress,action_status:status,update_note:note,blocker:blocker||null,evidence_description:evidence||null,evidence_reference:reference||null,recorded_by:a.user.id});
 if(historyError)fail("unavailable");
 revalidatePath("/official/my-work");revalidatePath("/official/resolutions");redirect("/official/my-work?status=updated");
}

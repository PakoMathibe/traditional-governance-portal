"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
export async function manageAppealHearing(form:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(), id=String(form.get("id")??""), mode=String(form.get("mode")??"");
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(id))redirect("/official/land/appeal-hearings?status=invalid");
 let error;
 if(mode==="schedule"){
 const reviewer=String(form.get("reviewer")??""),time=String(form.get("time")??""),place=String(form.get("place")??"").trim();
 if(!uuid.test(reviewer)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)||place.length<2||place.length>500)redirect("/official/land/appeal-hearings?status=invalid");
 const result=await db.schema("makgotla").rpc("schedule_appeal_hearing",{v:id,reviewer,at_time:time+":00+02:00",place});error=result.error;
 }else if(mode==="reschedule"){
 const time=String(form.get("time")??""),place=String(form.get("place")??"").trim(),reason=String(form.get("reason")??"").trim();
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)||place.length<2||place.length>500||reason.length<10||reason.length>2000)redirect("/official/land/appeal-hearings?status=invalid");
 const result=await db.schema("makgotla").rpc("reschedule_appeal_hearing",{v:id,at_time:time+":00+02:00",place,reason});error=result.error;
 }else if(mode==="attendance"){
 const value=String(form.get("attendance")??"");if(!["present","absent","excused"].includes(value))redirect("/official/land/appeal-hearings?status=invalid");
 const result=await db.schema("makgotla").rpc("record_appeal_attendance",{v:id,attendance_value:value});error=result.error;
 }else if(mode==="adjudicate"){
 const minutes_text=String(form.get("minutes")??"").trim(),outcome_text=String(form.get("outcome")??""),reasons_text=String(form.get("reasons")??"").trim();
 if(minutes_text.length<10||minutes_text.length>8000||reasons_text.length<10||reasons_text.length>4000||!["upheld","amended","reversed","referred_back"].includes(outcome_text))redirect("/official/land/appeal-hearings?status=invalid");
 const result=await db.schema("makgotla").rpc("adjudicate_appeal_hearing",{v:id,minutes_text,outcome_text,reasons_text});error=result.error;
 }else redirect("/official/land/appeal-hearings?status=invalid");
 if(error)redirect("/official/land/appeal-hearings?status=failed");
 revalidatePath("/official/land/appeal-hearings");revalidatePath("/official/land/appeals");revalidatePath("/community/services/succession-appeals");
 redirect("/official/land/appeal-hearings?status=saved");
}
export async function reviewHearingEvidence(form:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const v=String(form.get("id")??""),result=String(form.get("result")??""),notes=String(form.get("notes")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["verified","inconclusive","not_verified"].includes(result)||notes.length<10||notes.length>4000)redirect("/official/land/appeal-hearings?status=invalid");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("review_appeal_evidence",{v,result,notes});
 if(error)redirect("/official/land/appeal-hearings?status=failed");
 revalidatePath("/official/land/appeal-hearings");revalidatePath("/community/services/succession-appeals");redirect("/official/land/appeal-hearings?status=saved");
}

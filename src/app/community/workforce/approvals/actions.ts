"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
const fail=(s:string):never=>redirect("/community/workforce/approvals?status="+s);
async function signedIn(){const s=await createClient(),{data:{user},error}=await s.auth.getUser();if(error||!user)redirect("/login");return {s,user};}
export async function submitTeamLeaveRequest(f:FormData){
 const {s}=await signedIn(),employee=String(f.get("employmentId")??""),type=String(f.get("leaveTypeId")??""),cover=String(f.get("coverEmploymentId")??""),start=String(f.get("startDate")??""),end=String(f.get("endDate")??""),days=Number(f.get("daysRequested")),reason=String(f.get("reason")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(employee)||!/^[0-9a-f-]{36}$/i.test(type)||(cover&&!/^[0-9a-f-]{36}$/i.test(cover))||!start||!end||!Number.isFinite(days)||days<=0||days>365||reason.length<3||reason.length>2000)fail("invalid");
 const {error}=await s.schema("makgotla").rpc("supervisor_submit_workforce_leave_request",{p_employment_record_id:employee,p_leave_type_id:type,p_start_date:start,p_end_date:end,p_days_requested:days,p_reason:reason,p_cover_employment_record_id:cover||null});
 if(error){console.error("Supervisor leave submission failed",error.code);fail("submit_error");}
 redirect("/community/workforce/approvals?status=submitted");
}
export async function decideTeamLeaveRequest(f:FormData){
 const {s,user}=await signedIn(),id=String(f.get("requestId")??""),decision=String(f.get("decision")??""),reason=String(f.get("reason")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected"].includes(decision)||reason.length<3||reason.length>2000)fail("invalid");
 const {data:request,error:lookupError}=await s.schema("makgotla").from("workforce_leave_requests").select("authority_id,submitted_by").eq("id",id).maybeSingle();
 const authorityId=request?.authority_id;
 if(lookupError||!authorityId||request?.submitted_by===user.id)fail("decision_error");
 const {error}=await s.schema("makgotla").rpc("decide_workforce_leave_request",{p_authority_id:authorityId,p_leave_request_id:id,p_decision:decision,p_reason:reason});
 if(error){console.error("Supervisor leave decision failed",error.code);fail(error.message?.includes("Insufficient leave balance")?"decision_error":"decision_error");}
 redirect("/community/workforce/approvals?status="+decision);
}

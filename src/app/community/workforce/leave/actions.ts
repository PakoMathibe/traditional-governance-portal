"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
const fail=(s:string):never=>redirect("/community/workforce/leave?status="+s);
async function signedIn(){const s=await createClient(),{data:{user},error}=await s.auth.getUser();if(error||!user)redirect("/login");return s;}
export async function submitMyLeaveRequest(f:FormData){
 const s=await signedIn(),type=String(f.get("leaveTypeId")??""),start=String(f.get("startDate")??""),end=String(f.get("endDate")??""),days=Number(f.get("daysRequested")),reason=String(f.get("reason")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(type)||!start||!end||!Number.isFinite(days)||days<=0||days>365||reason.length<3||reason.length>2000)fail("invalid");
 const {error}=await s.schema("makgotla").rpc("employee_submit_workforce_leave_request",{p_leave_type_id:type,p_start_date:start,p_end_date:end,p_days_requested:days,p_reason:reason});
 if(error){console.error("Employee leave submission failed",error.code);fail(error.message?.includes("cover arrangement")?"cover_required":error.message?.includes("overlapping")?"overlap":"submit_error");}
 redirect("/community/workforce/leave?status=submitted");
}
export async function cancelMyLeaveRequest(f:FormData){
 const s=await signedIn(),id=String(f.get("requestId")??""),reason=String(f.get("reason")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(id)||reason.length<3||reason.length>2000)fail("invalid");
 const {error}=await s.schema("makgotla").rpc("employee_cancel_workforce_leave_request",{p_leave_request_id:id,p_reason:reason});
 if(error){console.error("Employee leave cancellation failed",error.code);fail("cancel_error");}
 redirect("/community/workforce/leave?status=cancelled");
}

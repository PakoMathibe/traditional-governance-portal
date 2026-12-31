"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function go(s:string):never{redirect("/official/meetings/minutes?status="+s);}
function val(f:FormData,k:string,max:number){const v=String(f.get(k)??"").trim();if(v.length>max)go("invalid");return v;}
async function admin(){const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");return a;}
function refresh(){revalidatePath("/official/meetings/minutes");revalidatePath("/official/resolutions");}
export async function saveMinutes(f:FormData){
 const a=await admin(),id=val(f,"meetingId",64),minutes=val(f,"minutes",30000);if(!uuid.test(id))go("invalid");
 const db=await createClient();const {data,error}=await db.schema("makgotla").from("governance_meetings").update({minutes:minutes||null,updated_at:new Date().toISOString()}).eq("id",id).eq("authority_id",a.membership.authority_id).eq("meeting_status","held").select("id");
 if(error||!data?.length)go("error");refresh();go("saved");
}
export async function proposeResolution(f:FormData){
 const a=await admin(),id=val(f,"meetingId",64),title=val(f,"title",180),number=val(f,"number",100),text=val(f,"resolution",10000);
 if(!uuid.test(id)||title.length<2||text.length<2)go("invalid");
 const db=await createClient();const {data:m,error:e}=await db.schema("makgotla").from("governance_meetings").select("id,body_id").eq("id",id).eq("authority_id",a.membership.authority_id).eq("meeting_status","held").maybeSingle();
 if(e||!m)go("error");
 const {error}=await db.schema("makgotla").from("governance_resolutions").insert({authority_id:a.membership.authority_id,body_id:m.body_id,meeting_id:m.id,title,resolution_number:number||null,resolution_text:text,resolution_status:"proposed",created_by:a.user.id});
 if(error)go("error");refresh();go("proposed");
}
export async function decideResolution(f:FormData){
 const a=await admin(),id=val(f,"resolutionId",64),decision=val(f,"decision",20),notes=val(f,"notes",4000);
 if(!uuid.test(id)||!["approved","rejected","deferred","withdrawn"].includes(decision))go("invalid");
 const db=await createClient();const {data,error}=await db.schema("makgotla").from("governance_resolutions").update({resolution_status:decision,decision_notes:notes||null,decided_at:["approved","rejected"].includes(decision)?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("id",id).eq("authority_id",a.membership.authority_id).eq("resolution_status","proposed").select("id");
 if(error||!data?.length)go("error");refresh();go("decided");
}

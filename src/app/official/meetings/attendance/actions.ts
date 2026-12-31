"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";
export async function recordAttendance(form:FormData) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const meeting=String(form.get("meeting")??""), membership=String(form.get("membership")??""), status=String(form.get("attendance")??""), notes=String(form.get("notes")??"").trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const go=(s:string):never=>redirect("/official/meetings/attendance?"+(uuid.test(meeting)?"meeting="+meeting+"&":"")+"status="+s);
 if(!uuid.test(meeting)||!uuid.test(membership)||!["present","apology","absent","excused"].includes(status)||notes.length>2000) go("error");
 const db=await createClient(), authority=a.membership.authority_id;
 const {data:m,error:me}=await db.schema("makgotla").from("governance_meetings").select("id,body_id,starts_at,meeting_status").eq("id",meeting).eq("authority_id",authority).single();
 if(me||!m||!["scheduled","held"].includes(m.meeting_status)) return go("error");
 const {data:b,error:be}=await db.schema("makgotla").from("governance_body_memberships").select("id,person_id,starts_at,ends_at,membership_status").eq("id",membership).eq("authority_id",authority).eq("body_id",m.body_id).single();
 const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(m.starts_at));
 if(be||!b||b.membership_status!=="active"||b.starts_at>date||(b.ends_at&&b.ends_at<date)) return go("error");
 const {data:existing,error:lookup}=await db.schema("makgotla").from("governance_meeting_attendance").select("id").eq("authority_id",authority).eq("meeting_id",meeting).eq("body_membership_id",membership).maybeSingle();
 if(lookup) return go("error");
 const values={authority_id:authority,body_id:m.body_id,meeting_id:meeting,body_membership_id:membership,person_id:b.person_id,attendance_status:status,notes:notes||null,recorded_by:a.user.id};
 const table=db.schema("makgotla").from("governance_meeting_attendance");
 const result=existing?await table.update(values).eq("id",existing.id).eq("authority_id",authority).select("id"):await table.insert(values).select("id");
 if(result.error||!result.data?.length) return go("error");
 revalidatePath("/official/meetings/attendance"); go("saved");
}

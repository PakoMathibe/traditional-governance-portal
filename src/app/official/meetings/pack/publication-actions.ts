"use server";
import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";import {verifyOfficialAccess} from "@/lib/auth/official-access";import {createClient} from "@/lib/supabase/server";
export async function publishMeetingPack(form:FormData){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const meetingId=String(form.get("meetingId")??"");if(!/^[0-9a-f-]{36}$/i.test(meetingId))redirect("/official/meetings/pack?status=invalid");
 const db=await createClient();const {data,error}=await db.schema("makgotla").rpc("publish_meeting_pack",{p_meeting_id:meetingId});
 if(error||!data)redirect("/official/meetings/pack?meeting="+meetingId+"&status=publish_error");
 revalidatePath("/official/meetings/pack");revalidatePath("/community/calendar");
 redirect("/official/meetings/pack?meeting="+meetingId+"&status=published");
}
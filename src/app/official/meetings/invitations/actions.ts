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

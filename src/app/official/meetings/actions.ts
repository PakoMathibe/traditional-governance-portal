"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

async function admin() {
  const a = await verifyOfficialAccess();
  if (a.status === "unauthenticated") redirect("/official-access");
  if (a.status !== "authorised" || a.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");
  return a;
}
function go(status: string): never { redirect("/official/meetings?status=" + status); }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function scheduleMeeting(form: FormData) {
  const a = await admin();
  const body = String(form.get("body") ?? ""), title = String(form.get("title") ?? "").trim();
  const type = String(form.get("type") ?? ""), start = String(form.get("start") ?? ""), end = String(form.get("end") ?? "");
  const venue = String(form.get("venue") ?? "").trim(), agenda = String(form.get("agenda") ?? "").trim();
  const quorum = Number(form.get("quorum") ?? 0);
  const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (!uuid.test(body) || title.length < 2 || title.length > 180 || !["ordinary","special","annual","emergency","other"].includes(type) || !datePattern.test(start) || (end && !datePattern.test(end)) || !Number.isInteger(quorum) || quorum < 0 || quorum > 10000 || venue.length > 300 || agenda.length > 10000) go("invalid");
  const starts = new Date(start + ":00+02:00"), ends = end ? new Date(end + ":00+02:00") : null;
  if (!Number.isFinite(starts.getTime()) || (ends && (!Number.isFinite(ends.getTime()) || ends < starts))) go("invalid");
  const db = await createClient();
  const {error} = await db.schema("makgotla").from("governance_meetings").insert({
    authority_id:a.membership.authority_id, body_id:body, title, meeting_type:type, meeting_status:"scheduled",
    starts_at:starts.toISOString(), ends_at:ends?.toISOString() ?? null, venue:venue || null, agenda:agenda || null, quorum_required:quorum, created_by:a.user.id
  });
  if (error) go("error");
  revalidatePath("/official/meetings"); go("created");
}
export async function changeMeetingStatus(form: FormData) {
  const a = await admin();
  const id = String(form.get("id") ?? ""), status = String(form.get("meetingStatus") ?? "");
  if (!uuid.test(id) || !["held","postponed","cancelled"].includes(status)) go("invalid");
  const db = await createClient();
  const {data,error} = await db.schema("makgotla").from("governance_meetings").update({meeting_status:status,updated_at:new Date().toISOString()})
    .eq("id",id).eq("authority_id",a.membership.authority_id).eq("meeting_status","scheduled").select("id");
  if (error || !data?.length) go("error");
  revalidatePath("/official/meetings"); go("updated");
}

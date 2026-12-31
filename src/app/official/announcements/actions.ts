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
function go(status: string): never { redirect("/official/announcements?status=" + status); }
function refresh() {
  revalidatePath("/official/announcements");
  revalidatePath("/community/announcements");
}
export async function createAnnouncement(form: FormData) {
  const a = await admin();
  const title = String(form.get("title") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  const kind = String(form.get("kind") ?? "");
  if (title.length < 3 || title.length > 180 || body.length < 3 || body.length > 10000 || !["announcement","notice","newsletter"].includes(kind)) go("invalid");
  const db = await createClient();
  const { error } = await db.schema("makgotla").from("community_announcements").insert({
    authority_id: a.membership.authority_id, created_by: a.user.id, title, body, kind, target_unit_id: String(form.get("unit") ?? "") || null
  });
  if (error) go("error");
  refresh(); go("created");
}
export async function changeAnnouncement(form: FormData) {
  const a = await admin();
  const id = String(form.get("id") ?? "");
  const action = String(form.get("action") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !["publish","withdraw"].includes(action)) go("invalid");
  const db = await createClient();
  const { error } = await db.schema("makgotla").rpc(action === "publish" ? "publish_community_announcement" : "withdraw_community_announcement", {p_id:id});
  if (error) go("error");
  refresh(); go(action === "publish" ? "published" : "withdrawn");
}
export async function assignUnit(form: FormData) {
  const a = await admin();
  const unit = String(form.get("unit") ?? ""), person = String(form.get("person") ?? "");
  if (!unit || !person) go("invalid");
  const db = await createClient();
  const {error} = await db.schema("makgotla").from("community_unit_memberships").insert({authority_id:a.membership.authority_id,unit_id:unit,person_id:person});
  if(error) go("error");
  refresh(); go("assigned");
}
export async function removeUnit(form: FormData) {
  const a = await admin();
  const db = await createClient();
  const {error} = await db.schema("makgotla").from("community_unit_memberships").delete().eq("authority_id",a.membership.authority_id).eq("unit_id",String(form.get("unit") ?? "")).eq("person_id",String(form.get("person") ?? ""));
  if(error) go("error");
  refresh(); go("removed");
}

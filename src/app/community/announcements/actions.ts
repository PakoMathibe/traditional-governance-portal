"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function markAnnouncementRead(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) redirect("/community/announcements");
  const db = await createClient();
  const {data:{user}} = await db.auth.getUser();
  if (!user) redirect("/login");
  await db.schema("makgotla").rpc("read_community_announcement",{p_id:id});
  revalidatePath("/community/announcements");
  revalidatePath("/community/notifications");
  redirect("/community/announcements");
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function updateCommunityProfile(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone || null;

  if (!fullName || fullName.length > 200 || (phone && !/^[+0-9\s().-]{7,25}$/.test(phone))) {
    redirect("/community?profile=error");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data, error } = await supabase
    .schema("makgotla")
    .from("user_profiles")
    .update({ full_name: fullName, phone })
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (error || !data) {
    console.error("Community profile update failed:", error?.message ?? "Profile record unavailable");
    redirect("/community?profile=error");
  }

  redirect("/community?profile=updated");
}

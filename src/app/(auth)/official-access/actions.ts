"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

export type OfficialLoginState = {
  error: string | null;
};

export async function officialSignIn(
  _prevState: OfficialLoginState,
  formData: FormData
): Promise<OfficialLoginState> {
  const identifier = String(formData.get("identifier") ?? "")
    .trim()
    .toLowerCase();

  const password = String(formData.get("password") ?? "");

  if (!identifier || !password) {
    return { error: "Enter your username or email and password." };
  }

  let email = identifier;

  // Resolve usernames privately on the server.
  if (!identifier.includes("@")) {
    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(identifier)) {
      return { error: "Incorrect credentials or unauthorised access." };
    }

    try {
      const admin = createAdminClient();

      const { data: profile, error: lookupError } = await admin
        .schema("makgotla")
        .from("user_profiles")
        .select("user_id")
        .eq("username", identifier)
        .maybeSingle();

      if (lookupError || !profile) {
        return { error: "Incorrect credentials or unauthorised access." };
      }

      const { data: userResult, error: userError } =
        await admin.auth.admin.getUserById(profile.user_id);

      if (userError || !userResult.user?.email) {
        return { error: "Incorrect credentials or unauthorised access." };
      }

      email = userResult.user.email.toLowerCase();
    } catch {
      return { error: "Unable to sign in at the moment. Please try again." };
    }
  }

  const supabase = await createClient();

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: "Incorrect credentials or unauthorised access." };
  }

  // Single authoritative check. Shared with /official/page.tsx.
  const access = await verifyOfficialAccess();

  if (access.status === "authorised" || access.status === "authorised_platform") {
    redirect("/official");
  }

  // Every failure path after a successful password check ends the session,
  // so a member who reaches this doorway does not stay half-authenticated.
  await supabase.auth.signOut();

  if (access.status === "unauthenticated") {
    return { error: "Unable to verify your account. Please try again." };
  }

  if (access.status === "verification_error") {
    return { error: "Unable to verify official access. Please try again." };
  }

  return { error: "This account is not authorised for official access." };
}
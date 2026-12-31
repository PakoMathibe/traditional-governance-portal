"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type LoginState = {
  error: string | null;
};

export async function signIn(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const identifier = String(formData.get("identifier") ?? "")
    .trim()
    .toLowerCase();

  const password = String(formData.get("password") ?? "");

  if (!identifier || !password) {
    return { error: "Enter your username or email and password." };
  }

  let email = identifier;

  // If the user entered a username, resolve it on the server.
  if (!identifier.includes("@")) {
    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(identifier)) {
      return { error: "Incorrect username/email or password." };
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
        return { error: "Incorrect username/email or password." };
      }

      const { data: userResult, error: userError } =
        await admin.auth.admin.getUserById(profile.user_id);

      if (userError || !userResult.user?.email) {
        return { error: "Incorrect username/email or password." };
      }

      email = userResult.user.email.toLowerCase();
    } catch (error) {
      console.error("Username lookup failed:", error);
      return { error: "Unable to sign in at the moment. Please try again." };
    }
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("Sign-in failed:", error.message);
    return { error: "Incorrect username/email or password." };
  }

  redirect("/community");
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ResetPasswordState = {
  error: string | null;
};

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(
    formData.get("confirmPassword") ?? ""
  );

  if (password.length < 12 || password.length > 128) {
    return {
      error: "Your password must be between 12 and 128 characters.",
    };
  }

  if (password !== confirmPassword) {
    return {
      error: "The passwords do not match.",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?error=recovery");
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password,
  });

  if (updateError) {
    console.error("Password update failed.");

    return {
      error: "We could not update your password. Please try again.",
    };
  }

  await supabase.auth.signOut();

  redirect("/login?status=password-updated");
}
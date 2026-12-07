"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Server Action for the sign-out button.
 *
 * Identical behaviour to the POST route handler in ./route.ts; kept
 * separate so the UI can call it directly from a form action without
 * a client component, and so verification (curl) and usage (form)
 * do not depend on each other.
 */
export async function signOutAction() {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Sign-out failed:", error.message);
  }

  redirect("/");
}
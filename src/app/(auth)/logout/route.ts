
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Signs out the current user and returns them to the
 * login page for the portal they signed out from.
 *
 * The destination is restricted to known local paths.
 */
export async function POST(request: Request) {
  const supabase = await createClient();

  const formData = await request.formData();
  const requestedDestination = formData.get("redirectTo");

  const destination =
    requestedDestination === "/official-access"
      ? "/official-access"
      : "/login";

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Sign-out failed:", error.message);
  }

  return NextResponse.redirect(
    new URL(destination, request.url),
    { status: 303 }
  );
}

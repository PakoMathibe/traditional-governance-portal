import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedPath = requestUrl.searchParams.get("next");

  // Only allow redirects to local paths.
  // Prevent external redirects such as https://example.com or //example.com.
  const safePath =
    requestedPath &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//")
      ? requestedPath
      : "/login";

  const destination = new URL(safePath, requestUrl.origin);

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=verification", requestUrl.origin)
    );
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Email verification callback failed:", error.message);

    return NextResponse.redirect(
      new URL("/login?error=verification", requestUrl.origin)
    );
  }

  return NextResponse.redirect(destination);
}
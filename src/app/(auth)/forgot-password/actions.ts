"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type RecoveryState = {
  success: boolean;
  error: string | null;
};

export async function requestPasswordReset(
  _prevState: RecoveryState,
  formData: FormData
): Promise<RecoveryState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      success: false,
      error: "Enter a valid email address.",
    };
  }

  try {
    const requestHeaders = await headers();

    const originHeader = requestHeaders.get("origin");
    const forwardedHost = requestHeaders.get("x-forwarded-host");
    const host = forwardedHost || requestHeaders.get("host");

    let origin: string;

    if (originHeader) {
      origin = new URL(originHeader).origin;
    } else if (host) {
      const protocol =
        requestHeaders.get("x-forwarded-proto") ||
        (host.startsWith("localhost") ? "http" : "https");

      origin = new URL(`${protocol}://${host}`).origin;
    } else {
      return {
        success: false,
        error: "Unable to process your request. Please try again.",
      };
    }

    const redirectTo = new URL(
      "/auth/callback?next=/reset-password",
      origin
    ).toString();

    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      console.error("Password recovery request failed.");
      return {
        success: false,
        error: "Unable to process your request. Please try again later.",
      };
    }

    return {
      success: true,
      error: null,
    };
  } catch {
    console.error("Password recovery request could not be completed.");

    return {
      success: false,
      error: "Unable to process your request. Please try again later.",
    };
  }
}
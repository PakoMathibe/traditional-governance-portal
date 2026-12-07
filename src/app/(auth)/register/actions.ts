"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function fail(code: string): never {
  redirect(`/register?error=${code}`);
}

export async function registerCommunityMember(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const authorityId = String(formData.get("authorityId") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(
    formData.get("confirmPassword") ?? ""
  );

  const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,29}$/;
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phonePattern = /^[+0-9\s().-]{7,25}$/;

  if (
    fullName.length < 2 ||
    fullName.length > 160 ||
    !usernamePattern.test(username) ||
    !emailPattern.test(email) ||
    email.length > 254 ||
    !phonePattern.test(phone) ||
    !uuidPattern.test(authorityId) ||
    password.length < 12 ||
    password.length > 128 ||
    password !== confirmPassword
  ) {
    fail("invalid");
  }

  let admin;

  try {
    admin = createAdminClient();

    // Only authorities explicitly marked active can accept applications.
    const { data: authority, error: authorityError } = await admin
      .schema("makgotla")
      .from("traditional_authorities")
      .select("id")
      .eq("id", authorityId)
      .eq("status", "active")
      .maybeSingle();

    if (authorityError || !authority) {
      fail("invalid");
    }
  } catch {
    fail("unavailable");
  }

  const supabase = await createClient();
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");

  const emailRedirectTo = origin
    ? `${origin}/auth/callback?next=/login`
    : undefined;

  const { data, error: signupError } = await supabase.auth.signUp({
    email,
    password,
    options: emailRedirectTo
      ? { emailRedirectTo }
      : undefined,
  });

  if (signupError || !data.user) {
    console.error("Community signup could not be completed.");
    fail("registration");
  }

  // Supabase may return an empty identities array for an existing email.
  // Do not create records against an account that was not newly registered.
  if (data.user.identities?.length === 0) {
    redirect("/register?status=check-email");
  }

  const userId = data.user.id;

  try {
    const { error: profileError } = await admin
      .schema("makgotla")
      .from("user_profiles")
      .insert({
        user_id: userId,
        full_name: fullName,
        phone,
        username,
      });

    if (profileError) {
      throw profileError;
    }

    const { error: registrationError } = await admin
      .schema("makgotla")
      .from("community_registration_requests")
      .insert({
        user_id: userId,
        authority_id: authorityId,
        status: "pending",
        registration_channel: "self_service",
      });

    if (registrationError) {
      throw registrationError;
    }
  } catch (error) {
    console.error("Community registration records could not be created.");

    // Remove the newly created Auth account if provisioning failed.
    // Its dependent profile and registration records cascade on deletion.
    await admin.auth.admin.deleteUser(userId);

    fail("registration");
  }

  redirect("/register?status=check-email");
}
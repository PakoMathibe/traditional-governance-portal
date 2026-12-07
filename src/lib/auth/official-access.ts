import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type OfficialUser = {
  id: string;
  email: string | null;
};

export type OfficialMembership = {
  authority_id: string;
  role_code: "authority_admin" | "governance_official";
  role_title: string | null;
  governance_unit_id: string | null;
};

export type OfficialAccessResult =
  | { status: "authorised"; user: OfficialUser; membership: OfficialMembership }
  | { status: "authorised_platform"; user: OfficialUser }
  | { status: "unauthenticated" }
  | { status: "unauthorised" }
  | { status: "verification_error" };

/**
 * Verifies whether the authenticated user has an active
 * platform appointment or an active governance appointment.
 *
 * Privilege model:
 * - The user identity is taken only from supabase.auth.getUser()
 *   on the authenticated client. It is never taken from a request
 *   parameter or form field.
 * - makgotla.platform_administrators has SELECT revoked from
 *   authenticated and granted only to service_role, so that
 *   lookup uses the server-only admin client, with the verified
 *   user.id as its sole input.
 * - makgotla.authority_memberships is queried on the authenticated
 *   client, so existing RLS policies remain in force.
 */
export async function verifyOfficialAccess(): Promise<OfficialAccessResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { status: "unauthenticated" };
  }

  const identity: OfficialUser = { id: user.id, email: user.email ?? null };

  // Platform administrators: privileged table, admin client, verified id only.
  try {
    const admin = createAdminClient();
    const now = new Date().toISOString();

    const { data: platformAppointments, error: platformError } = await admin
      .schema("makgotla")
      .from("platform_administrators")
      .select("id")
      .eq("user_id", user.id)
      .eq("appointment_status", "active")
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gt.${now}`)
      .limit(1);

    if (platformError) {
      console.error("Platform administrator verification failed.");
      return { status: "verification_error" };
    }

    if (platformAppointments && platformAppointments.length > 0) {
      return { status: "authorised_platform", user: identity };
    }
  } catch {
    console.error("Platform administrator verification could not be completed.");
    return { status: "verification_error" };
  }

  // Authority officials: authenticated client, RLS in force.
  const now = new Date().toISOString();

  const { data: memberships, error: membershipError } = await supabase
    .schema("makgotla")
    .from("authority_memberships")
    .select(
      "authority_id, role_code, role_title, membership_status, governance_unit_id, starts_at, ends_at"
    )
    .eq("user_id", user.id)
    .eq("membership_status", "active")
    .in("role_code", ["authority_admin", "governance_official"])
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`);

  if (membershipError) {
    console.error("Official membership verification failed.");
    return { status: "verification_error" };
  }

  const match = (memberships ?? []).find((membership) => {
    if (membership.role_code === "authority_admin") {
      return membership.governance_unit_id === null;
    }

    if (membership.role_code === "governance_official") {
      return membership.governance_unit_id !== null;
    }

    return false;
  });

  if (!match) {
    return { status: "unauthorised" };
  }

  return {
    status: "authorised",
    user: identity,
    membership: {
      authority_id: match.authority_id,
      role_code: match.role_code as OfficialMembership["role_code"],
      role_title: match.role_title,
      governance_unit_id: match.governance_unit_id,
    },
  };
}
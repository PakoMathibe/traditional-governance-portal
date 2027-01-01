import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeSecretMatch } from "@/lib/notification-worker/worker-utils.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "Pragma": "no-cache" } });
}

function authorised(request: NextRequest) {
  return safeSecretMatch(
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null,
    process.env.NOTIFICATION_WORKER_CONTROL_SECRET
  );
}

export async function GET(request: NextRequest) {
  if (!authorised(request)) return response({ error: "Unauthorized" }, 401);
  try {
    const { data, error } = await createAdminClient().schema("makgotla").rpc("get_official_notification_worker_status");
    if (error) {
      console.error("Notification worker status query failed:", error.message);
      return response({ error: "Worker status is unavailable" }, 503);
    }
    return response(data as Record<string, unknown>);
  } catch {
    return response({ error: "Worker status is not configured" }, 503);
  }
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return response({ error: "Unauthorized" }, 401);
  let body: unknown;
  try { body = await request.json(); }
  catch { return response({ error: "Invalid request body" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return response({ error: "Invalid control request" }, 400);

  const input = body as { action?: unknown; batch_size?: unknown; min_interval_seconds?: unknown };
  const allowed = ["pause", "resume", "enable", "disable", "configure"];
  if (typeof input.action !== "string" || !allowed.includes(input.action)) {
    return response({ error: "Unsupported worker control action" }, 400);
  }
  if (input.batch_size !== undefined && (!Number.isInteger(input.batch_size) || Number(input.batch_size) < 1 || Number(input.batch_size) > 10)) {
    return response({ error: "batch_size must be an integer between 1 and 10" }, 400);
  }
  if (input.min_interval_seconds !== undefined && (!Number.isInteger(input.min_interval_seconds) || Number(input.min_interval_seconds) < 900 || Number(input.min_interval_seconds) > 86400)) {
    return response({ error: "min_interval_seconds must be between 900 and 86400" }, 400);
  }

  try {
    const { data, error } = await createAdminClient().schema("makgotla").rpc("set_official_notification_worker_control", {
      p_action: input.action, p_batch_size: input.batch_size ?? null,
      p_min_interval_seconds: input.min_interval_seconds ?? null,
      p_actor_user_id: null, p_actor_source: "worker_secret",
    });
    if (error) {
      console.error("Notification worker control update failed:", error.message);
      return response({ error: "Worker control update failed" }, 503);
    }
    return response(data as Record<string, unknown>);
  } catch {
    return response({ error: "Worker control is not configured" }, 503);
  }
}

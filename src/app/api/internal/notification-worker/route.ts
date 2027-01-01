import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseBatchSize, safeSecretMatch } from "@/lib/notification-worker/worker-utils.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type ClaimedDelivery = {
  outbox_id: string;
  authority_id: string;
  recipient_user_id: string;
  channel: "email" | "sms";
  destination: string;
  lease_token: string;
  attempt_number: number;
};

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "Pragma": "no-cache" },
  });
}

export async function GET() {
  return response({ error: "Method not allowed" }, 405);
}

export async function POST(request: NextRequest) {
  if (!safeSecretMatch(
    request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "") ?? null,
    process.env.NOTIFICATION_WORKER_SECRET
  )) {
    return response({ error: "Unauthorized" }, 401);
  }

  // S92 retains the deliberately dry-run-only execution boundary.
  if ((process.env.NOTIFICATION_WORKER_MODE ?? "dry_run") !== "dry_run") {
    return response({ error: "Live notification delivery is disabled in this release" }, 503);
  }

  let body: unknown = {};
  const rawBody = await request.text();
  if (rawBody.trim()) {
    try {
      body = JSON.parse(rawBody) as unknown;
    } catch {
      return response({ error: "Invalid request body" }, 400);
    }
  }

  let batchSize: number;
  try {
    batchSize = parseBatchSize(body);
  } catch {
    return response({ error: "batch_size must be an integer between 1 and 10" }, 400);
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .schema("makgotla")
      .rpc("claim_official_notification_deliveries", { p_batch_size: batchSize });

    if (error) {
      console.error("Notification worker claim failed:", error.message);
      return response({ error: "Worker could not claim delivery jobs" }, 503);
    }

    const claimed = (data ?? []) as ClaimedDelivery[];
    let eligible = 0;
    let suppressed = 0;
    let leaseLost = 0;
    let deferred = 0;

    for (const job of claimed) {
      const { data: isEligible, error: validationError } = await supabase
        .schema("makgotla")
        .rpc("validate_official_notification_delivery", {
          p_outbox_id: job.outbox_id,
          p_lease_token: job.lease_token,
          p_destination: job.destination,
        });

      if (validationError) {
        // Leave the lease intact. The bounded lease recovery function will
        // return it to the queue after expiry; never bypass the final check.
        console.error("Notification worker eligibility check failed:", validationError.message);
        deferred += 1;
        continue;
      }

      const { data: disposition, error: finishError } = await supabase
        .schema("makgotla")
        .rpc("finish_official_notification_dry_run", {
          p_outbox_id: job.outbox_id,
          p_lease_token: job.lease_token,
          p_still_eligible: isEligible === true,
        });

      if (finishError) {
        console.error("Notification worker dry-run finalisation failed:", finishError.message);
        deferred += 1;
        continue;
      }

      if (disposition === "lease_lost") {
        leaseLost += 1;
      } else if (disposition === "pending") {
        eligible += 1;
      } else if (disposition === "cancelled") {
        suppressed += 1;
      }
    }

    return response({
      mode: "dry_run",
      claimed: claimed.length,
      eligible_for_future_delivery: eligible,
      suppressed_after_final_recheck: suppressed,
      lease_lost: leaseLost,
      deferred_for_lease_recovery: deferred,
      provider_submissions: 0,
      messages_sent: 0,
    });
  } catch (error) {
    console.error("Notification worker failed:", error);
    return response({ error: "Notification worker is not configured" }, 503);
  }
}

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
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "Pragma": "no-cache" } });
}

function authorised(request: NextRequest) {
  return safeSecretMatch(
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null,
    process.env.NOTIFICATION_WORKER_SECRET
  );
}

export async function GET() {
  return response({ error: "Method not allowed" }, 405);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return response({ error: "Unauthorized" }, 401);
  if ((process.env.NOTIFICATION_WORKER_MODE ?? "dry_run") !== "dry_run") {
    return response({ error: "Live notification delivery is disabled in this release" }, 503);
  }

  let body: unknown = {};
  const rawBody = await request.text();
  if (rawBody.trim()) {
    try { body = JSON.parse(rawBody) as unknown; }
    catch { return response({ error: "Invalid request body" }, 400); }
  }

  let requestedBatch: number;
  try { requestedBatch = parseBatchSize(body); }
  catch { return response({ error: "batch_size must be an integer between 1 and 10" }, 400); }

  let supabase: ReturnType<typeof createAdminClient>;
  try { supabase = createAdminClient(); }
  catch {
    console.error("Notification worker admin client configuration is missing");
    return response({ error: "Worker is not configured" }, 503);
  }

  let runId: string | null = null;
  const metrics = { claimed: 0, eligible: 0, suppressed: 0, lease_lost: 0, deferred: 0 };
  try {
    const triggerSource = request.headers.get("x-notification-trigger") === "scheduled" ? "scheduled" : "manual";
    const { data: beginData, error: beginError } = await supabase
      .schema("makgotla").rpc("begin_official_notification_worker_run", { p_trigger_source: triggerSource });

    if (beginError || !beginData) {
      console.error("Notification worker start gate failed:", beginError?.message ?? "No result");
      return response({ error: "Worker start gate unavailable" }, 503);
    }

    if (beginData.should_run !== true) {
      return response({
        mode: "dry_run", status: "skipped", reason: beginData.reason,
        run_id: beginData.run_id, provider_submissions: 0, messages_sent: 0,
      });
    }

    runId = beginData.run_id;
    const batchSize = Math.min(requestedBatch, Number(beginData.batch_size) || 10);
    const { data, error } = await supabase
      .schema("makgotla").rpc("claim_official_notification_deliveries", { p_batch_size: batchSize });

    if (error) {
      console.error("Notification worker claim failed:", error.message);
      await supabase.schema("makgotla").rpc("finish_official_notification_worker_run", {
        p_run_id: runId, p_status: "failed", p_metrics: metrics, p_error_code: "claim_failed",
      });
      return response({ error: "Worker could not claim delivery jobs", run_id: runId }, 503);
    }

    const claimed = (data ?? []) as ClaimedDelivery[];
    metrics.claimed = claimed.length;

    for (const job of claimed) {
      const { data: isEligible, error: validationError } = await supabase
        .schema("makgotla").rpc("validate_official_notification_delivery", {
          p_outbox_id: job.outbox_id, p_lease_token: job.lease_token, p_destination: job.destination,
        });
      if (validationError) {
        console.error("Notification worker eligibility check failed:", validationError.message);
        metrics.deferred += 1;
        continue;
      }

      const { data: disposition, error: finishError } = await supabase
        .schema("makgotla").rpc("finish_official_notification_dry_run", {
          p_outbox_id: job.outbox_id, p_lease_token: job.lease_token, p_still_eligible: isEligible === true,
        });
      if (finishError) {
        console.error("Notification worker dry-run finalisation failed:", finishError.message);
        metrics.deferred += 1;
        continue;
      }

      if (disposition === "lease_lost") metrics.lease_lost += 1;
      else if (disposition === "pending") metrics.eligible += 1;
      else if (disposition === "cancelled") metrics.suppressed += 1;
    }

    const { error: finishRunError } = await supabase.schema("makgotla").rpc(
      "finish_official_notification_worker_run",
      { p_run_id: runId, p_status: "completed", p_metrics: metrics, p_error_code: null }
    );
    if (finishRunError) {
      console.error("Notification worker run history finalisation failed:", finishRunError.message);
      return response({ error: "Worker completed but run history could not be finalised", run_id: runId }, 503);
    }

    return response({
      mode: "dry_run", status: "completed", run_id: runId,
      claimed: metrics.claimed, eligible_for_future_delivery: metrics.eligible,
      suppressed_after_final_recheck: metrics.suppressed, lease_lost: metrics.lease_lost,
      deferred_for_lease_recovery: metrics.deferred, provider_submissions: 0, messages_sent: 0,
    });
  } catch (error) {
    console.error("Notification worker execution failed:", error);
    if (runId) {
      await supabase.schema("makgotla").rpc("finish_official_notification_worker_run", {
        p_run_id: runId, p_status: "failed", p_metrics: metrics, p_error_code: "unexpected_worker_error",
      });
    }
    return response({ error: "Notification worker execution failed", run_id: runId }, 503);
  }
}

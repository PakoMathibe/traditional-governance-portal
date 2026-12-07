import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Use the server-only client so readiness is independent of anonymous
    // permissions on authority records.
    const supabase = createAdminClient();

    const { error } = await supabase
      .schema("makgotla")
      .from("traditional_authorities")
      .select("id")
      .limit(1)
      .maybeSingle();

    if (error) {
      // Database details stay in server logs, not in the public response.
      console.error("Makgotla database readiness check failed:", error);

      return NextResponse.json(
        {
          status: "error",
          service: "makgotla",
          database: "unavailable",
          timestamp: new Date().toISOString(),
        },
        {
          status: 503,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        service: "makgotla",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Makgotla health check could not run:", error);

    return NextResponse.json(
      {
        status: "error",
        service: "makgotla",
        database: "unavailable",
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}

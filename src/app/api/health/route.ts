
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .schema("makgotla")
      .from("traditional_authorities")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Makgotla database connection error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Database connection failed",
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Makgotla database connection successful",
      schema: "makgotla",
      connected: true,
      recordsFound: data.length,
    });
  } catch (error) {
    console.error("Health check error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to Makgotla database",
      },
      { status: 500 }
    );
  }
}
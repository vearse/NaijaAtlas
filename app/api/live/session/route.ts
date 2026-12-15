import { NextResponse } from "next/server";
import { assertLiveAdmin, liveAdminKey } from "@/lib/live/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!liveAdminKey()) {
    return NextResponse.json({
      ok: false,
      configured: false,
      error: "Set LIVE_RESULTS_ADMIN_KEY in the server environment.",
    });
  }
  const error = assertLiveAdmin(request);
  return NextResponse.json({ ok: !error, configured: true, error });
}

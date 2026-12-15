import { NextResponse } from "next/server";
import { publicLiveSnapshot } from "@/lib/live/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const state = new URL(request.url).searchParams.get("state");
    const snapshot = await publicLiveSnapshot(state);
    return NextResponse.json(snapshot);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load results.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

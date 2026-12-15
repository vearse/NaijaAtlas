import { NextResponse } from "next/server";
import { listLiveStates } from "@/lib/live/directory";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ states: listLiveStates() });
}

import { NextResponse } from "next/server";
import { searchLiveWards } from "@/lib/live/directory";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? "";
  const q = url.searchParams.get("q") ?? "";
  return NextResponse.json({ wards: searchLiveWards(state, q) });
}

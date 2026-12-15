import { NextResponse } from "next/server";
import {
  LIVE_ADMIN_COOKIE,
  keysMatch,
  liveAdminKey,
  liveAdminToken,
} from "@/lib/live/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const key = liveAdminKey();
  if (!key) {
    return NextResponse.json(
      { error: "Set LIVE_RESULTS_ADMIN_KEY in the server environment." },
      { status: 503 }
    );
  }
  const body = (await request.json().catch(() => null)) as { key?: string } | null;
  const submitted = body?.key?.trim() ?? "";
  if (!submitted || !keysMatch(submitted, key)) {
    return NextResponse.json({ error: "That key is not correct." }, { status: 401 });
  }

  const secure = new URL(request.url).protocol === "https:";
  const response = NextResponse.json({ ok: true });
  response.cookies.set(LIVE_ADMIN_COOKIE, liveAdminToken(key), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

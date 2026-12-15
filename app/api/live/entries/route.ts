import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { assertLiveAdmin } from "@/lib/live/auth";
import { parseLiveResult, type LiveEntryKind } from "@/lib/live/parseResult";
import { listWardEntries, saveLiveEntry } from "@/lib/live/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = assertLiveAdmin(request);
  if (denied) return NextResponse.json({ error: denied }, { status: 401 });
  const url = new URL(request.url);
  const lgaId = url.searchParams.get("lgaId") ?? "";
  const ward = url.searchParams.get("ward") ?? "";
  if (!lgaId || !ward) {
    return NextResponse.json({ error: "Choose a ward first." }, { status: 400 });
  }
  try {
    const entries = await listWardEntries(lgaId, ward);
    return NextResponse.json({ entries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load entries.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = assertLiveAdmin(request);
  if (denied) return NextResponse.json({ error: denied }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    stateId?: string;
    lgaId?: string;
    wardName?: string;
    kind?: LiveEntryKind;
    text?: string;
  } | null;

  const stateId = body?.stateId?.trim() ?? "";
  const lgaId = body?.lgaId?.trim() ?? "";
  const wardName = body?.wardName?.trim() ?? "";
  const kind = body?.kind === "unit" ? "unit" : body?.kind === "ward" ? "ward" : null;
  if (!stateId || !lgaId || !wardName || !kind) {
    return NextResponse.json({ error: "Choose a state and ward first." }, { status: 400 });
  }

  const parsed = parseLiveResult(body?.text ?? "", kind);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    await saveLiveEntry({
      id: randomUUID(),
      stateId,
      lgaId,
      wardName,
      kind,
      unitLabel: parsed.value.unitLabel ?? "",
      votes: parsed.value,
    });
    const entries = await listWardEntries(lgaId, wardName);
    return NextResponse.json({ ok: true, entries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the result.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

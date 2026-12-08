import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { fromUnknownError, jsonError, jsonOk } from "@/lib/api/http";
import { requireSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { jsonBind } from "@/lib/db/json";
import { newId } from "@/lib/db/ids";
import { SAVE_KINDS, saves } from "@/lib/db/schema";

export const runtime = "nodejs";

const saveBody = z.object({
  kind: z.enum(SAVE_KINDS),
  entityId: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  href: z.string().trim().max(500).optional().nullable(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();
    const rows = await db
      .select()
      .from(saves)
      .where(eq(saves.userId, session.user.id))
      .orderBy(desc(saves.createdAt))
      .limit(200);
    return jsonOk({ saves: rows });
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = saveBody.parse(await req.json());
    const db = getDb();

    const href =
      body.href && body.href.startsWith("/") && !body.href.startsWith("//")
        ? body.href.slice(0, 500)
        : null;

    const existing = await db.query.saves.findFirst({
      where: and(
        eq(saves.userId, session.user.id),
        eq(saves.kind, body.kind),
        eq(saves.entityId, body.entityId)
      ),
    });

    if (existing) {
      const [row] = await db
        .update(saves)
        .set({
          title: body.title,
          href,
          details: jsonBind(body.details ?? existing.details ?? {}),
          updatedAt: new Date(),
        })
        .where(eq(saves.id, existing.id))
        .returning();
      return jsonOk({ save: row, created: false });
    }

    const [row] = await db
      .insert(saves)
      .values({
        id: newId("save"),
        userId: session.user.id,
        kind: body.kind,
        entityId: body.entityId,
        title: body.title,
        href,
        details: jsonBind(body.details ?? {}),
      })
      .returning();

    return jsonOk({ save: row, created: true }, { status: 201 });
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return jsonError("Missing save id.");

    const db = getDb();
    const deleted = await db
      .delete(saves)
      .where(and(eq(saves.id, id), eq(saves.userId, session.user.id)))
      .returning({ id: saves.id });

    if (!deleted.length) return jsonError("Save not found.", 404);
    return jsonOk({ ok: true });
  } catch (err) {
    return fromUnknownError(err);
  }
}

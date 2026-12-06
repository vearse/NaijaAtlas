import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { fromUnknownError, jsonError, jsonOk } from "@/lib/api/http";
import { requireSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { newId, newShortCode } from "@/lib/db/ids";
import { shortLinks } from "@/lib/db/schema";
import { sanitizeSharePath } from "@/lib/links/validatePath";

export const runtime = "nodejs";

const createBody = z.object({
  path: z.string().min(1).max(4000),
  label: z.string().trim().max(120).optional().nullable(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();
    const rows = await db
      .select()
      .from(shortLinks)
      .where(eq(shortLinks.userId, session.user.id))
      .orderBy(desc(shortLinks.createdAt))
      .limit(100);
    return jsonOk({ links: rows });
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = createBody.parse(await req.json());
    const path = sanitizeSharePath(body.path);
    if (!path) {
      return jsonError(
        "Only atlas map share paths can be shortened (civic, places, explore, …)."
      );
    }

    const db = getDb();
    const existing = await db.query.shortLinks.findFirst({
      where: and(
        eq(shortLinks.userId, session.user.id),
        eq(shortLinks.path, path)
      ),
    });
    if (existing) {
      return jsonOk({ link: existing, created: false });
    }

    let code = newShortCode();
    for (let i = 0; i < 5; i++) {
      try {
        const [row] = await db
          .insert(shortLinks)
          .values({
            id: newId("link"),
            code,
            path,
            userId: session.user.id,
            label: body.label?.trim() || null,
          })
          .returning();
        return jsonOk({ link: row, created: true }, { status: 201 });
      } catch (err) {
        if (err instanceof Error && /unique|duplicate|23505/i.test(err.message)) {
          code = newShortCode();
          continue;
        }
        throw err;
      }
    }
    return jsonError("Could not allocate a short code. Try again.", 503);
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireSession();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return jsonError("Missing link id.");

    const db = getDb();
    const deleted = await db
      .delete(shortLinks)
      .where(and(eq(shortLinks.id, id), eq(shortLinks.userId, session.user.id)))
      .returning({ id: shortLinks.id });

    if (!deleted.length) return jsonError("Link not found.", 404);
    return jsonOk({ ok: true });
  } catch (err) {
    return fromUnknownError(err);
  }
}

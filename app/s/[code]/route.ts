import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shortLinks } from "@/lib/db/schema";
import { sanitizeSharePath } from "@/lib/links/validatePath";
import { sql } from "drizzle-orm";

export const runtime = "nodejs";

const CODE_RE = /^[a-z0-9]{6,16}$/;

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> }
) {
  const { code: raw } = await ctx.params;
  const code = raw.toLowerCase();
  if (!CODE_RE.test(code)) {
    return NextResponse.redirect(new URL("/", process.env.BETTER_AUTH_URL ?? "http://localhost:3000"));
  }

  try {
    const db = getDb();
    const row = await db.query.shortLinks.findFirst({
      where: eq(shortLinks.code, code),
    });
    if (!row) {
      return NextResponse.redirect(new URL("/", _req.url));
    }

    const path = sanitizeSharePath(row.path);
    if (!path) {
      return NextResponse.redirect(new URL("/", _req.url));
    }

    void db
      .update(shortLinks)
      .set({ clicks: sql`${shortLinks.clicks} + 1` })
      .where(eq(shortLinks.id, row.id))
      .catch(() => undefined);

    return NextResponse.redirect(new URL(path, _req.url), 302);
  } catch {
    return NextResponse.redirect(new URL("/", _req.url));
  }
}

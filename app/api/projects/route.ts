import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { fromUnknownError, jsonError, jsonOk } from "@/lib/api/http";
import { rateLimit } from "@/lib/api/rateLimit";
import { requireSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { jsonBind } from "@/lib/db/json";
import { newId, newShortCode } from "@/lib/db/ids";
import {
  PROJECT_TYPES,
  projects,
  shortLinks,
  type ProjectType,
} from "@/lib/db/schema";
import { restorePathFromState } from "@/lib/projects/restorePath";
import { sanitizeSharePath } from "@/lib/links/validatePath";

export const runtime = "nodejs";

const createBody = z.object({
  title: z.string().trim().min(1).max(160),
  type: z.enum(
    PROJECT_TYPES as unknown as [ProjectType, ...ProjectType[]]
  ),
  state: z.record(z.string(), z.unknown()),
  visibility: z.enum(["private", "public"]).optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();
    const rows = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, session.user.id))
      .orderBy(desc(projects.updatedAt))
      .limit(100);
    return jsonOk({ projects: rows });
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const limit = rateLimit(`project:${session.user.id}`, 20, 60_000);
    if (!limit.ok) {
      return jsonError(`Too many saves. Retry in ${limit.retryAfterSec}s.`, 429);
    }

    const body = createBody.parse(await req.json());
    const path =
      restorePathFromState(body.type, body.state) ??
      sanitizeSharePath(
        typeof body.state.restorePath === "string" ? body.state.restorePath : ""
      );
    if (!path) {
      return jsonError("Project state must include a shareable atlas path.");
    }

    const db = getDb();
    const projectId = newId("proj");
    const [project] = await db
      .insert(projects)
      .values({
        id: projectId,
        userId: session.user.id,
        title: body.title,
        type: body.type,
        state: jsonBind({ ...body.state, restorePath: path }),
        visibility: body.visibility ?? "private",
      })
      .returning();

    let code = newShortCode();
    let link = null;
    for (let i = 0; i < 5; i++) {
      try {
        const [row] = await db
          .insert(shortLinks)
          .values({
            id: newId("link"),
            code,
            path,
            userId: session.user.id,
            label: body.title.slice(0, 120),
          })
          .returning();
        link = row;
        break;
      } catch (err) {
        if (err instanceof Error && /unique|duplicate|23505/i.test(err.message)) {
          code = newShortCode();
          continue;
        }
        throw err;
      }
    }

    return jsonOk(
      { project, link, shortUrl: link ? `/s/${link.code}` : null },
      { status: 201 }
    );
  } catch (err) {
    return fromUnknownError(err);
  }
}
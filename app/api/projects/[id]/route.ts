import { eq } from "drizzle-orm";
import { fromUnknownError, jsonError, jsonOk } from "@/lib/api/http";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const session = await getSession();
    const db = getDb();
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, id),
    });
    if (!project) return jsonError("Project not found.", 404);
    if (
      project.visibility === "private" &&
      session?.user?.id !== project.userId
    ) {
      return jsonError("Project not found.", 404);
    }
    return jsonOk({ project });
  } catch (err) {
    return fromUnknownError(err);
  }
}
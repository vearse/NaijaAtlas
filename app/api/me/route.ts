import { eq } from "drizzle-orm";
import { z } from "zod";
import { fromUnknownError, jsonOk } from "@/lib/api/http";
import {
  isValidPreferredName,
  normalizePreferredName,
} from "@/lib/auth/names";
import { containsProfanity } from "@/lib/auth/profanity";
import { requireSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { user } from "@/lib/db/schema";
import { getUserLearnStats } from "@/lib/learn/submitRun";

export const runtime = "nodejs";

const patchBody = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  preferredName: z.string().trim().min(1).max(40).optional(),
  country: z.string().trim().max(64).optional().nullable(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();
    const row = await db.query.user.findFirst({
      where: eq(user.id, session.user.id),
      columns: {
        id: true,
        email: true,
        name: true,
        preferredName: true,
        country: true,
      },
    });
    const stats = await getUserLearnStats(session.user.id);
    return jsonOk({
      user: {
        id: session.user.id,
        email: session.user.email,
        name: row?.name ?? session.user.name,
        preferredName: row?.preferredName ?? session.user.preferredName,
        country: row?.country ?? null,
      },
      learn: stats,
    });
  } catch (err) {
    return fromUnknownError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const body = patchBody.parse(await req.json());
    const updates: {
      name?: string;
      preferredName?: string;
      country?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (body.name) updates.name = body.name;
    if (body.preferredName !== undefined) {
      const preferred = normalizePreferredName(body.preferredName);
      if (!isValidPreferredName(preferred)) {
        throw new Error(
          "Preferred name can use letters, numbers, spaces, hyphens, and apostrophes."
        );
      }
      if (containsProfanity(preferred)) {
        throw new Error("Preferred name is not allowed on public leaderboards.");
      }
      updates.preferredName = preferred;
    }
    if (body.country !== undefined) {
      const c = body.country?.trim().slice(0, 64) ?? null;
      updates.country = c || null;
    }

    const db = getDb();
    const [row] = await db
      .update(user)
      .set(updates)
      .where(eq(user.id, session.user.id))
      .returning({
        id: user.id,
        email: user.email,
        name: user.name,
        preferredName: user.preferredName,
        country: user.country,
      });

    return jsonOk({ user: row });
  } catch (err) {
    return fromUnknownError(err);
  }
}

import { createHash } from "node:crypto";
import { z } from "zod";
import { rateLimit } from "@/lib/api/rateLimit";
import { fromUnknownError, jsonError, jsonOk } from "@/lib/api/http";
import { requireSession } from "@/lib/auth/session";
import { gradeSubmission } from "@/lib/learn/gradeSubmission";
import { submitLearnRun } from "@/lib/learn/submitRun";
import { loadLearnFactBase } from "@/lib/server/loadLearnFactBase";

export const runtime = "nodejs";

const pickSchema = z.object({
  key: z.string().min(1).max(120),
  pickedId: z.string().max(80).nullable(),
});

const bodySchema = z.object({
  modeId: z.string().min(1).max(40),
  difficulty: z.enum(["easy", "standard", "hard"]).optional(),
  picks: z.array(pickSchema).min(1).max(100),
  timeMs: z.number().int().min(0).max(3_600_000),
  bestStreak: z.number().int().min(0).max(100).optional(),
  /** Optional client score — rejected when it diverges from server grade. */
  score: z.number().int().min(0).max(1_000_000).optional(),
});

function submissionKey(
  userId: string,
  modeId: string,
  picks: { key: string; pickedId: string | null }[]
): string {
  const raw = `${userId}:${modeId}:${picks.map((p) => `${p.key}:${p.pickedId ?? ""}`).join("|")}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const limit = rateLimit(`learn-run:${session.user.id}`, 40, 60_000);
    if (!limit.ok) {
      return jsonError(`Too many submissions. Retry in ${limit.retryAfterSec}s.`, 429);
    }

    const body = bodySchema.parse(await req.json());
    const fb = loadLearnFactBase();
    const graded = gradeSubmission(fb, {
      modeId: body.modeId,
      difficulty: body.difficulty ?? "standard",
      picks: body.picks,
      timeMs: body.timeMs,
      clientScore: body.score,
    });

    const key = submissionKey(session.user.id, graded.modeId, body.picks);
    const result = await submitLearnRun(session.user.id, graded, {
      bestStreak: body.bestStreak,
      submissionKey: key,
    });

    return jsonOk({
      ...result,
      graded: {
        correct: graded.correct,
        total: graded.total,
        score: graded.score,
        pct: graded.pct,
        xp: graded.xp,
        boardTier: graded.boardTier,
      },
    });
  } catch (err) {
    return fromUnknownError(err);
  }
}
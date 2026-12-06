import { z } from "zod";
import { fromUnknownError, jsonOk } from "@/lib/api/http";
import { getSession } from "@/lib/auth/session";
import { getHallLeaderboard } from "@/lib/learn/hallLeaderboard";
import type { LeaderboardPeriod } from "@/lib/learn/period";

export const runtime = "nodejs";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  period: z.enum(["all", "month", "week", "day"]).optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = querySchema.parse({
      limit: searchParams.get("limit") ?? undefined,
      period: searchParams.get("period") ?? undefined,
    });
    const session = await getSession();
    const board = await getHallLeaderboard({
      period: (parsed.period ?? "all") as LeaderboardPeriod,
      limit: parsed.limit ?? 20,
      viewerUserId: session?.user?.id ?? null,
    });
    return jsonOk(board, {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (err) {
    return fromUnknownError(err);
  }
}
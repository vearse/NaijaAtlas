import { and, eq, gte } from "drizzle-orm";
import {
  rankPlayers,
  type AggregatedPlayer,
  withRanks,
} from "@/lib/learn/leaderboardRank";
import { periodStart, type LeaderboardPeriod } from "@/lib/learn/period";
import { getDb } from "@/lib/db/client";
import { learnRuns, user } from "@/lib/db/schema";

export type HallRow = AggregatedPlayer & {
  rank: number;
  /** Fastest game in the period (display column). */
  fastestTimeMs: number;
};

export type HallLeaderboard = {
  period: LeaderboardPeriod;
  periodStart: string | null;
  top: HallRow[];
  viewer: HallRow | null;
  /** Points the viewer still needs to pass the rank above. 0 when they lead. */
  pointsToNext: number | null;
  totalPlayers: number;
};

type CacheEntry = { at: number; data: HallLeaderboard };
const CACHE_MS = 30_000;
const cache = new Map<string, CacheEntry>();

function runBeatsBest(
  run: {
    score: number;
    pct: number;
    timeMs: number;
    createdAt: Date;
  },
  best: {
    score: number;
    pct: number;
    timeMs: number;
    createdAt: Date;
  }
): boolean {
  if (run.score !== best.score) return run.score > best.score;
  if (run.pct !== best.pct) return run.pct > best.pct;
  if (run.timeMs !== best.timeMs) return run.timeMs < best.timeMs;
  return run.createdAt < best.createdAt;
}

function aggregate(
  rows: {
    userId: string;
    preferredName: string;
    country: string | null;
    score: number;
    pct: number;
    correct: number;
    total: number;
    timeMs: number;
    createdAt: Date;
  }[]
): AggregatedPlayer[] {
  const map = new Map<
    string,
    AggregatedPlayer & {
      bestRunTimeMs: number;
      bestCreatedAt: Date;
      fastestTimeMs: number;
      correctSum: number;
      answerSum: number;
    }
  >();

  for (const row of rows) {
    const cur = map.get(row.userId);
    if (!cur) {
      map.set(row.userId, {
        userId: row.userId,
        preferredName: row.preferredName,
        country: row.country,
        totalPoints: row.score,
        bestScore: row.score,
        accuracy: row.total ? Math.round((row.correct / row.total) * 100) : 0,
        bestPct: row.pct,
        gamesPlayed: 1,
        bestTimeMs: row.timeMs,
        bestRunTimeMs: row.timeMs,
        lastAchievedAt: row.createdAt,
        bestCreatedAt: row.createdAt,
        fastestTimeMs: row.timeMs,
        correctSum: row.correct,
        answerSum: row.total,
      });
      continue;
    }
    cur.gamesPlayed++;
    cur.totalPoints += row.score;
    cur.correctSum += row.correct;
    cur.answerSum += row.total;
    cur.accuracy = cur.answerSum
      ? Math.round((cur.correctSum / cur.answerSum) * 100)
      : 0;
    if (row.timeMs < cur.fastestTimeMs) cur.fastestTimeMs = row.timeMs;
    const probe = {
      score: row.score,
      pct: row.pct,
      timeMs: row.timeMs,
      createdAt: row.createdAt,
    };
    const incumbent = {
      score: cur.bestScore,
      pct: cur.bestPct,
      timeMs: cur.bestRunTimeMs,
      createdAt: cur.bestCreatedAt,
    };
    if (runBeatsBest(probe, incumbent)) {
      cur.bestScore = row.score;
      cur.bestPct = row.pct;
      cur.bestTimeMs = row.timeMs;
      cur.bestRunTimeMs = row.timeMs;
      cur.lastAchievedAt = row.createdAt;
      cur.bestCreatedAt = row.createdAt;
    }
  }

  return [...map.values()].map(
    ({
      bestCreatedAt: _,
      bestRunTimeMs: __,
      fastestTimeMs: ___,
      correctSum: ____,
      answerSum: _____,
      ...p
    }) => p
  );
}

export async function getHallLeaderboard(opts: {
  period: LeaderboardPeriod;
  limit?: number;
  viewerUserId?: string | null;
}): Promise<HallLeaderboard> {
  const limit = Math.min(50, Math.max(1, opts.limit ?? 20));
  const cacheKey = `${opts.period}:${limit}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS && !opts.viewerUserId) {
    return hit.data;
  }

  const start = periodStart(opts.period);
  const db = getDb();
  const conditions = start ? [gte(learnRuns.createdAt, start)] : [];

  const rows = await db
    .select({
      userId: learnRuns.userId,
      preferredName: user.preferredName,
      country: user.country,
      score: learnRuns.score,
      pct: learnRuns.pct,
      correct: learnRuns.correct,
      total: learnRuns.total,
      timeMs: learnRuns.timeMs,
      createdAt: learnRuns.createdAt,
    })
    .from(learnRuns)
    .innerJoin(user, eq(user.id, learnRuns.userId))
    .where(conditions.length ? and(...conditions) : undefined);

  const fastestByUser = new Map<string, number>();
  for (const row of rows) {
    const prev = fastestByUser.get(row.userId);
    if (prev === undefined || row.timeMs < prev) {
      fastestByUser.set(row.userId, row.timeMs);
    }
  }

  const players = rankPlayers(aggregate(rows));
  const ranked = withRanks(players).map((r) => ({
    ...r,
    fastestTimeMs: fastestByUser.get(r.userId) ?? r.bestTimeMs,
  }));
  const top = ranked.slice(0, limit);

  let viewer: HallRow | null = null;
  let pointsToNext: number | null = null;
  if (opts.viewerUserId) {
    viewer = ranked.find((r) => r.userId === opts.viewerUserId) ?? null;
    if (viewer && viewer.rank > 1) {
      const ahead = ranked[viewer.rank - 2];
      pointsToNext = ahead
        ? Math.max(0, ahead.totalPoints - viewer.totalPoints)
        : null;
    } else if (viewer) {
      pointsToNext = 0;
    }
  }

  const data: HallLeaderboard = {
    period: opts.period,
    periodStart: start?.toISOString() ?? null,
    top,
    viewer,
    pointsToNext,
    totalPlayers: ranked.length,
  };
  cache.set(cacheKey, {
    at: Date.now(),
    data: { ...data, viewer: null, pointsToNext: null },
  });
  return data;
}

/** Invalidate cache after a new run (best-effort). */
export function bustHallLeaderboardCache() {
  cache.clear();
}
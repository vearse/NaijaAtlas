import type { BoardTier } from "@/lib/learn/boardTier";

export type AggregatedPlayer = {
  userId: string;
  preferredName: string;
  country: string | null;
  /** Sum of points from every game in the period. */
  totalPoints: number;
  bestScore: number;
  /** Overall accuracy across games in the period. */
  accuracy: number;
  bestPct: number;
  gamesPlayed: number;
  bestTimeMs: number;
  lastAchievedAt: Date;
};

/** Sort: total points → accuracy → faster time → earlier achievement. */
export function rankPlayers(players: AggregatedPlayer[]): AggregatedPlayer[] {
  return [...players].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.bestTimeMs !== b.bestTimeMs) return a.bestTimeMs - b.bestTimeMs;
    return a.lastAchievedAt.getTime() - b.lastAchievedAt.getTime();
  });
}

export function withRanks<T extends AggregatedPlayer>(
  sorted: T[]
): (T & { rank: number })[] {
  return sorted.map((p, i) => ({ ...p, rank: i + 1 }));
}

export function findUserRank(
  rows: { rank: number; userId: string }[],
  userId: string
): number | null {
  const hit = rows.find((r) => r.userId === userId);
  return hit?.rank ?? null;
}

export function tierFromFilter(tier: string): BoardTier {
  return tier === "hard" ? "hard" : "classic";
}
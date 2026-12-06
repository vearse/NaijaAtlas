import type { QuizDifficulty } from "@/lib/learn/questions";

/** Public leaderboard boards — Classic vs Hard only. */
export type BoardTier = "classic" | "hard";

export function toBoardTier(difficulty: QuizDifficulty): BoardTier {
  return difficulty === "hard" ? "hard" : "classic";
}

export function boardTierLabel(tier: BoardTier): string {
  return tier === "hard" ? "Hard" : "Classic";
}
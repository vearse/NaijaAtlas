import assert from "node:assert/strict";
import test from "node:test";
import { rankPlayers, withRanks } from "./leaderboardRank";

const base = {
  preferredName: "A",
  country: "NG" as string | null,
  accuracy: 80,
  bestPct: 80,
};

test("ranks by score then accuracy then time", () => {
  const sorted = rankPlayers([
    {
      ...base,
      userId: "1",
      preferredName: "Low",
      totalPoints: 500,
      bestScore: 500,
      bestPct: 80,
      gamesPlayed: 1,
      bestTimeMs: 100_000,
      lastAchievedAt: new Date("2026-01-02"),
    },
    {
      ...base,
      userId: "2",
      preferredName: "High",
      totalPoints: 900,
      bestScore: 900,
      bestPct: 90,
      gamesPlayed: 2,
      bestTimeMs: 120_000,
      lastAchievedAt: new Date("2026-01-03"),
    },
  ]);
  const ranked = withRanks(sorted);
  assert.equal(ranked[0].userId, "2");
  assert.equal(ranked[0].rank, 1);
});

test("tie-break faster time wins", () => {
  const sorted = rankPlayers([
    {
      ...base,
      userId: "a",
      preferredName: "Slow",
      totalPoints: 800,
      bestScore: 800,
      accuracy: 90,
      bestPct: 90,
      gamesPlayed: 1,
      bestTimeMs: 200_000,
      lastAchievedAt: new Date(),
    },
    {
      ...base,
      userId: "b",
      preferredName: "Fast",
      totalPoints: 800,
      bestScore: 800,
      accuracy: 90,
      bestPct: 90,
      gamesPlayed: 1,
      bestTimeMs: 90_000,
      lastAchievedAt: new Date(),
    },
  ]);
  assert.equal(sorted[0].userId, "b");
});
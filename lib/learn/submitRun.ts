import { and, count, desc, eq, gte, max, sum } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { jsonBind } from "@/lib/db/json";
import { databaseDialect } from "@/lib/env/database";
import { learnRuns, user } from "@/lib/db/schema";
import { newId } from "@/lib/db/ids";
import type { GradedSubmission } from "@/lib/learn/gradeSubmission";
import { bustHallLeaderboardCache } from "@/lib/learn/hallLeaderboard";
import { todayKey } from "@/lib/learn/rng";
import {
  DIFFICULTIES,
  getQuizMode,
  QUIZ_MODES,
  type QuizModeId,
} from "@/lib/learn/quizModes";
import type { QuizDifficulty } from "@/lib/learn/questions";

const DIFF_IDS = new Set(DIFFICULTIES.map((d) => d.id));

function normalizeDifficulty(
  modeId: string,
  raw?: string | null
): QuizDifficulty {
  const mode = getQuizMode(modeId as QuizModeId);
  // Daily / timed arcade modes do not expose the difficulty picker.
  if (mode.daily || mode.gameSeconds || mode.lives) return "standard";
  if (raw && DIFF_IDS.has(raw as QuizDifficulty)) {
    return raw as QuizDifficulty;
  }
  return "standard";
}

export type SubmitRunExtras = {
  bestStreak?: number;
  /** Hash of mode + picks for duplicate protection. */
  submissionKey?: string;
};

/**
 * Persist a server-graded Learn run. Every completed game is stored.
 */
export async function submitLearnRun(
  userId: string,
  graded: GradedSubmission,
  extras: SubmitRunExtras = {}
) {
  const bestStreak = Math.max(
    0,
    Math.min(graded.total, Math.floor(extras.bestStreak ?? 0))
  );
  const dayKey = todayKey();
  const answers = graded.questionKeys.slice(0, 100);

  const db = getDb();

  if (extras.submissionKey) {
    const since = new Date(Date.now() - 60_000);
    const [recent] = await db
      .select()
      .from(learnRuns)
      .where(
        and(eq(learnRuns.userId, userId), gte(learnRuns.createdAt, since))
      )
      .orderBy(desc(learnRuns.createdAt))
      .limit(1);
    const tag = recent?.answers?.[0];
    if (recent && tag === extras.submissionKey) {
      return { run: recent, improved: false, duplicate: true };
    }
  }

  const answersPayload =
    extras.submissionKey != null
      ? [extras.submissionKey, ...answers]
      : answers;

  const row = {
    id: newId("run"),
    userId,
    modeId: graded.modeId,
    difficulty: graded.difficulty,
    boardTier: graded.boardTier,
    dayKey,
    timeMs: graded.timeMs,
    correct: graded.correct,
    total: graded.total,
    score: graded.score,
    pct: graded.pct,
    xp: graded.xp,
    bestStreak,
    answers: jsonBind(answersPayload),
  };

  let run;
  if (databaseDialect() === "mysql") {
    await db.insert(learnRuns).values(row);
    const [inserted] = await db
      .select()
      .from(learnRuns)
      .where(eq(learnRuns.id, row.id))
      .limit(1);
    run = inserted;
  } else {
    const inserted = await db.insert(learnRuns).values(row).returning();
    run = inserted[0];
  }

  bustHallLeaderboardCache();
  return { run, improved: true, duplicate: false };
}

export type LeaderboardEntry = {
  rank: number;
  preferredName: string;
  pct: number;
  score: number;
  correct: number;
  total: number;
  xp: number;
  bestStreak: number;
  at: string;
};

export type LeaderboardGroup = {
  modeId: string;
  modeTitle: string;
  modeEmoji: string;
  category: string;
  difficulty: QuizDifficulty;
  difficultyLabel: string;
  /** Highlight hard boards — higher prestige. */
  prestige: boolean;
  entries: LeaderboardEntry[];
};

function usesScoreMetric(modeId: string) {
  return modeId === "blitz" || modeId === "survival";
}

async function fetchBoardSlice(opts: {
  modeId: string;
  difficulty: QuizDifficulty;
  dayKey: string;
  limit: number;
}): Promise<LeaderboardEntry[]> {
  const db = getDb();
  const orderCol = usesScoreMetric(opts.modeId)
    ? learnRuns.score
    : learnRuns.pct;

  const rows = await db
    .select({
      preferredName: user.preferredName,
      pct: learnRuns.pct,
      score: learnRuns.score,
      correct: learnRuns.correct,
      total: learnRuns.total,
      xp: learnRuns.xp,
      bestStreak: learnRuns.bestStreak,
      createdAt: learnRuns.createdAt,
    })
    .from(learnRuns)
    .innerJoin(user, eq(user.id, learnRuns.userId))
    .where(
      and(
        eq(learnRuns.modeId, opts.modeId),
        eq(learnRuns.difficulty, opts.difficulty),
        eq(learnRuns.dayKey, opts.dayKey)
      )
    )
    .orderBy(desc(orderCol), desc(learnRuns.xp), learnRuns.createdAt)
    .limit(opts.limit);

  return rows.map((row, i) => ({
    rank: i + 1,
    preferredName: row.preferredName,
    pct: row.pct,
    score: row.score,
    correct: row.correct,
    total: row.total,
    xp: row.xp,
    bestStreak: row.bestStreak,
    at: row.createdAt.toISOString(),
  }));
}

/**
 * Leaderboard grouped by game mode and difficulty.
 * Hard boards are returned first within each mode so prestige is visible.
 */
export async function getGroupedLeaderboard(opts: {
  dayKey?: string;
  limitPerBoard?: number;
  /** When set, only that mode’s boards are returned. */
  modeId?: string;
}) {
  const dayKey = opts.dayKey ?? todayKey();
  const limit = Math.min(50, Math.max(1, opts.limitPerBoard ?? 10));
  const modes = opts.modeId
    ? QUIZ_MODES.filter((m) => m.id === opts.modeId)
    : QUIZ_MODES;

  // Hard first — encourage the prestige track.
  const levelOrder: QuizDifficulty[] = ["hard", "standard", "easy"];

  const groups: LeaderboardGroup[] = [];

  for (const mode of modes) {
    const levels: QuizDifficulty[] =
      mode.daily || mode.gameSeconds || mode.lives
        ? ["standard"]
        : levelOrder;

    for (const difficulty of levels) {
      const meta = DIFFICULTIES.find((d) => d.id === difficulty)!;
      const entries = await fetchBoardSlice({
        modeId: mode.id,
        difficulty,
        dayKey,
        limit,
      });
      groups.push({
        modeId: mode.id,
        modeTitle: mode.title,
        modeEmoji: mode.emoji,
        category: mode.category,
        difficulty,
        difficultyLabel: meta.label,
        prestige: difficulty === "hard",
        entries,
      });
    }
  }

  // Sort: hard boards with scores first, then other hard, then rest by mode order.
  groups.sort((a, b) => {
    if (a.prestige !== b.prestige) return a.prestige ? -1 : 1;
    if (a.prestige && b.prestige) {
      const aFilled = a.entries.length > 0 ? 0 : 1;
      const bFilled = b.entries.length > 0 ? 0 : 1;
      if (aFilled !== bFilled) return aFilled - bFilled;
    }
    const ai = QUIZ_MODES.findIndex((m) => m.id === a.modeId);
    const bi = QUIZ_MODES.findIndex((m) => m.id === b.modeId);
    if (ai !== bi) return ai - bi;
    return levelOrder.indexOf(a.difficulty) - levelOrder.indexOf(b.difficulty);
  });

  return { dayKey, groups };
}

/** @deprecated Prefer getGroupedLeaderboard — kept for single-board callers. */
export async function getLeaderboard(opts: {
  modeId?: string;
  difficulty?: QuizDifficulty;
  dayKey?: string;
  limit?: number;
}) {
  const modeId = opts.modeId ?? "daily";
  const difficulty = normalizeDifficulty(modeId, opts.difficulty);
  const dayKey = opts.dayKey ?? todayKey();
  const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
  const entries = await fetchBoardSlice({
    modeId,
    difficulty,
    dayKey,
    limit,
  });
  return { modeId, difficulty, dayKey, entries };
}

export type LeaderboardRow = {
  preferredName: string;
  modeId: string;
  modeTitle: string;
  modeEmoji: string;
  category: string;
  difficulty: QuizDifficulty;
  difficultyLabel: string;
  pct: number;
  score: number;
  correct: number;
  total: number;
  xp: number;
  bestStreak: number;
};

/** Flat rows for a single table. Chips filter by game group on the client. */
export async function getLeaderboardRows(opts: {
  dayKey?: string;
  limit?: number;
  category?: string;
}) {
  const dayKey = opts.dayKey ?? todayKey();
  const limit = Math.min(200, Math.max(1, opts.limit ?? 100));
  const db = getDb();

  const rows = await db
    .select({
      preferredName: user.preferredName,
      modeId: learnRuns.modeId,
      difficulty: learnRuns.difficulty,
      pct: learnRuns.pct,
      score: learnRuns.score,
      correct: learnRuns.correct,
      total: learnRuns.total,
      xp: learnRuns.xp,
      bestStreak: learnRuns.bestStreak,
    })
    .from(learnRuns)
    .innerJoin(user, eq(user.id, learnRuns.userId))
    .where(eq(learnRuns.dayKey, dayKey))
    .orderBy(desc(learnRuns.score), desc(learnRuns.pct), learnRuns.createdAt)
    .limit(limit);

  const mapped: LeaderboardRow[] = rows.map((row) => {
    const mode = getQuizMode(row.modeId as QuizModeId);
    const difficulty = (row.difficulty || "standard") as QuizDifficulty;
    const meta = DIFFICULTIES.find((d) => d.id === difficulty);
    return {
      preferredName: row.preferredName,
      modeId: mode.id,
      modeTitle: mode.title,
      modeEmoji: mode.emoji,
      category: mode.category,
      difficulty,
      difficultyLabel: meta?.label ?? difficulty,
      pct: row.pct,
      score: row.score,
      correct: row.correct,
      total: row.total,
      xp: row.xp,
      bestStreak: row.bestStreak,
    };
  });

  const filtered = opts.category
    ? mapped.filter((r) => r.category === opts.category)
    : mapped;

  return { dayKey, rows: filtered };
}

export async function getUserLearnStats(userId: string) {
  const db = getDb();
  const [agg] = await db
    .select({
      runs: count(),
      xp: sum(learnRuns.xp),
      bestPct: max(learnRuns.pct),
      bestScore: max(learnRuns.score),
    })
    .from(learnRuns)
    .where(eq(learnRuns.userId, userId));

  const dayKey = todayKey();
  const dailyRuns = await db
    .select()
    .from(learnRuns)
    .where(
      and(
        eq(learnRuns.userId, userId),
        eq(learnRuns.modeId, "daily"),
        eq(learnRuns.dayKey, dayKey)
      )
    );

  const distinctModes = await db
    .select({ modeId: learnRuns.modeId })
    .from(learnRuns)
    .where(eq(learnRuns.userId, userId))
    .groupBy(learnRuns.modeId);

  const hardBest = await db.query.learnRuns.findFirst({
    where: and(
      eq(learnRuns.userId, userId),
      eq(learnRuns.boardTier, "hard")
    ),
    orderBy: [desc(learnRuns.score), desc(learnRuns.pct)],
  });

  return {
    runs: Number(agg?.runs ?? 0),
    xp: Number(agg?.xp ?? 0),
    bestPct: Number(agg?.bestPct ?? 0),
    bestScore: Number(agg?.bestScore ?? 0),
    regionsPlayed: distinctModes.length,
    dailyCompletedToday: dailyRuns.length,
    dailyToday: dailyRuns[0]
      ? {
          pct: dailyRuns[0].pct,
          score: dailyRuns[0].score,
          correct: dailyRuns[0].correct,
          total: dailyRuns[0].total,
        }
      : null,
    hardBest: hardBest
      ? { pct: hardBest.pct, score: hardBest.score }
      : null,
  };
}

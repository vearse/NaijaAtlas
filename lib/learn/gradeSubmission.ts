import type { QuizFactBase } from "@/lib/learn/factBase";
import { buildQuizIndex, type QuizQuestion } from "@/lib/learn/questions";
import { getQuizMode, type QuizModeId } from "@/lib/learn/quizModes";
import type { QuizDifficulty } from "@/lib/learn/questions";
import { questionFromKey, rebuildDailyQuestions } from "@/lib/learn/rebuildQuestion";
import { toBoardTier } from "@/lib/learn/boardTier";

export type GradedSubmission = {
  modeId: string;
  difficulty: QuizDifficulty;
  boardTier: "classic" | "hard";
  correct: number;
  total: number;
  pct: number;
  score: number;
  xp: number;
  timeMs: number;
  questionKeys: string[];
};

/** Points per correct answer. Easy 1, Standard 2, Hard 3. */
export const LEVEL_POINTS: Record<QuizDifficulty, number> = {
  easy: 1,
  standard: 2,
  hard: 3,
};

const MIN_MS_PER_Q: Record<QuizDifficulty, number> = {
  easy: 200,
  standard: 250,
  hard: 300,
};

export function gradeSubmission(
  fb: QuizFactBase,
  input: {
    modeId: string;
    difficulty: QuizDifficulty;
    picks: { key: string; pickedId: string | null }[];
    timeMs: number;
    clientScore?: number;
  }
): GradedSubmission {
  const mode = getQuizMode(input.modeId as QuizModeId);
  const difficulty =
    mode.daily || mode.gameSeconds || mode.lives
      ? "standard"
      : input.difficulty;
  const ix = buildQuizIndex(fb);

  let questions: (QuizQuestion | null)[];
  if (mode.daily) {
    const dailyQs = rebuildDailyQuestions(fb, input.picks.length || 10);
    const byKey = new Map(dailyQs.map((q) => [q.key, q]));
    questions = input.picks.map(
      (p) => byKey.get(p.key) ?? questionFromKey(ix, p.key, difficulty)
    );
  } else {
    questions = input.picks.map((p) =>
      questionFromKey(ix, p.key, difficulty)
    );
  }

  if (questions.every((q) => !q)) {
    throw new Error("Could not verify this game. Play again and resubmit.");
  }

  const gradedQs = questions.filter((q): q is QuizQuestion => q != null);
  const total = gradedQs.length;
  if (total === 0 || input.picks.length > 100) {
    throw new Error("Invalid answer count.");
  }

  const minTime = total * MIN_MS_PER_Q[difficulty];
  if (input.timeMs < minTime) {
    throw new Error("Completion time is impossibly fast.");
  }

  let correct = 0;
  const keyToQ = new Map(gradedQs.map((q) => [q.key, q]));
  for (const pick of input.picks) {
    const q = keyToQ.get(pick.key);
    if (!q) continue;
    const ok =
      pick.pickedId !== null &&
      pick.pickedId !== "" &&
      pick.pickedId === q.answerId;
    if (ok) correct++;
  }

  const level = LEVEL_POINTS[difficulty];
  const score = correct * level;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const xp = score * 10 + (mode.daily ? 20 : 0);

  return {
    modeId: mode.id,
    difficulty,
    boardTier: toBoardTier(difficulty),
    correct,
    total,
    pct,
    score,
    xp,
    timeMs: Math.min(7_200_000, Math.max(0, Math.floor(input.timeMs))),
    questionKeys: input.picks.map((p) => p.key),
  };
}
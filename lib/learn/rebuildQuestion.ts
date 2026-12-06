import type { QuizFactBase } from "@/lib/learn/factBase";
import {
  buildQuizIndex,
  buildQuizSession,
  getQuestionGenerator,
  type QuizDifficulty,
  type QuizIndex,
  type QuizQuestion,
} from "@/lib/learn/questions";
import { createRng, todayKey } from "@/lib/learn/rng";
import { filterForConfig, getQuizMode, type QuizConfig } from "@/lib/learn/quizModes";

/** Rebuild one question from its session key (`generatorId:subject`). */
export function questionFromKey(
  ix: QuizIndex,
  key: string,
  difficulty: QuizDifficulty
): QuizQuestion | null {
  const sep = key.indexOf(":");
  if (sep <= 0) return null;
  const generatorId = key.slice(0, sep);
  const subject = key.slice(sep + 1);
  const g = getQuestionGenerator(generatorId);
  if (!g) return null;
  const built = g.build(subject, {
    rng: createRng(1),
    difficulty,
    ix,
  });
  if (!built) return null;
  return {
    ...built,
    key,
    generatorId: g.id,
    topic: g.topic,
    kind: g.kind,
  };
}

export function rebuildDailyQuestions(
  fb: QuizFactBase,
  count: number
): QuizQuestion[] {
  const mode = getQuizMode("daily");
  const ix = buildQuizIndex(fb);
  const config: QuizConfig = {
    modeId: "daily",
    length: count,
    difficulty: "standard",
    topics: ["nigeria", "state", "lga"],
    stateId: null,
  };
  return buildQuizSession(
    ix,
    filterForConfig(mode, config),
    count,
    createRng(`daily-${todayKey()}`),
    "standard"
  );
}
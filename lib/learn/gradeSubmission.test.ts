import assert from "node:assert/strict";
import test from "node:test";
import { toBoardTier } from "./boardTier";
import { gradeSubmission } from "./gradeSubmission";
import { buildQuizIndex, buildQuizSession } from "./questions";
import { filterForConfig, getQuizMode } from "./quizModes";
import { createRng } from "./rng";
import { loadLearnFactBase } from "@/lib/server/loadLearnFactBase";

test("board tier maps difficulty", () => {
  assert.equal(toBoardTier("hard"), "hard");
  assert.equal(toBoardTier("standard"), "classic");
});

test("grades picks and rejects impossibly fast runs", () => {
  const fb = loadLearnFactBase();
  const mode = getQuizMode("classic");
  const ix = buildQuizIndex(fb);
  const qs = buildQuizSession(
    ix,
    filterForConfig(mode, {
      modeId: "classic",
      length: 5,
      difficulty: "standard",
      topics: ["state"],
      stateId: null,
    }),
    5,
    createRng(42),
    "standard"
  );
  assert.ok(qs.length >= 1);
  const picks = qs.map((q) => ({
    key: q.key,
    pickedId: q.answerId,
  }));

  const graded = gradeSubmission(fb, {
    modeId: "classic",
    difficulty: "standard",
    picks,
    timeMs: 60_000,
  });
  assert.equal(graded.correct, picks.length);
  assert.equal(graded.total, picks.length);
  assert.equal(graded.score, picks.length * 2);
  assert.equal(graded.boardTier, "classic");

  assert.throws(() =>
    gradeSubmission(fb, {
      modeId: "classic",
      difficulty: "standard",
      picks,
      timeMs: 100,
    })
  );
});
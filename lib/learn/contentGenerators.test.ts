import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CONTENT_GENERATORS } from "@/lib/learn/contentGenerators";
import { loadLearnFactBase } from "@/lib/server/loadLearnFactBase";
import { buildQuizIndex, buildQuizSession, getQuestionGenerator } from "@/lib/learn/questions";
import { createRng } from "@/lib/learn/rng";

const ix = buildQuizIndex(loadLearnFactBase());

describe("content question generators", () => {
  it("builds politics, history and civic questions from atlas files", () => {
    for (const topic of ["politics", "history", "civic"] as const) {
      const session = buildQuizSession(ix, { topics: [topic] }, 8, createRng(`mix-${topic}`), "standard");
      assert.ok(session.length >= 8, `${topic} produced ${session.length}`);
      for (const q of session) {
        assert.equal(q.options.length, 4);
        assert.ok(q.options.some((o) => o.id === q.answerId));
        const generator = getQuestionGenerator(q.generatorId);
        assert.ok(generator);
        const subject = q.key.slice(q.generatorId.length + 1);
        const rebuilt = generator.build(subject, { rng: createRng(1), difficulty: "hard", ix });
        assert.equal(rebuilt?.answerId, q.answerId);
      }
    }
  });

  it("draws state results and festivals as their own generators", () => {
    const stateResults = CONTENT_GENERATORS.find((g) => g.id === "pol-election-state");
    const festivals = CONTENT_GENERATORS.find((g) => g.id === "place-festival");
    assert.ok(stateResults && stateResults.subjects(ix).length > 30);
    assert.ok(festivals && festivals.subjects(ix).length > 3);
    const places = buildQuizSession(ix, { generatorIds: ["place-festival", "place-lake", "place-port"] }, 6, createRng("places"), "easy");
    assert.equal(places.length, 6);
    assert.ok(places.every((q) => q.topic === "nigeria"));
  });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { historicalVotesForParty } from "./constants";
import { prefillSharesFrom2023 } from "./calc";

const votes = {
  PDP: 40,
  APC: 35,
  LP: 12,
  others: 13,
};

test("ADC inherits PDP vote totals from 2023", () => {
  assert.equal(historicalVotesForParty(votes, "ADC"), 40);
  const shares = prefillSharesFrom2023(
    {
      stateId: "NG-LA",
      name: "Lagos",
      votes,
      validVotes: 100,
      percentOnly: false,
    },
    ["ADC", "APC", "NDC"]
  );
  assert.equal(shares.ADC, 40);
});

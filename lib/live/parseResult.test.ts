import assert from "node:assert/strict";
import test from "node:test";
import { parseLiveResult } from "./parseResult";

const sample = `Ward: EKAN
Lga: AKOKO NORTH EAST

EKAN ILE 1 & 11, SALEMS PRY. SCH. EKAN

APC: 217
NDC: 32
ADC: 15`;

test("unit paste keeps the polling unit name and the three counts", () => {
  const parsed = parseLiveResult(sample, "unit");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.apc, 217);
  assert.equal(parsed.value.ndc, 32);
  assert.equal(parsed.value.adc, 15);
  assert.equal(parsed.value.unitLabel, "EKAN ILE 1 & 11, SALEMS PRY. SCH. EKAN");
});

test("ward paste ignores the unit line and still requires all three parties", () => {
  const parsed = parseLiveResult(sample, "ward");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.unitLabel, null);
  assert.equal(parsed.value.apc, 217);
});

test("missing a party is rejected", () => {
  const parsed = parseLiveResult("APC: 10\nNDC: 4", "ward");
  assert.equal(parsed.ok, false);
});

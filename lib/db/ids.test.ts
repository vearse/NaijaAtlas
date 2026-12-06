import assert from "node:assert/strict";
import test from "node:test";
import { newShortCode } from "./ids";

test("short codes are 8 chars and unique enough", () => {
  const a = newShortCode();
  const b = newShortCode();
  assert.match(a, /^[0-9a-z]{8}$/);
  assert.match(b, /^[0-9a-z]{8}$/);
  assert.notEqual(a, b);
});
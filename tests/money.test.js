import test from "node:test";
import assert from "node:assert/strict";
import { isExactSplit, isNonNegativeAmount, isPositiveAmount, toAmount } from "../utils/money.js";

test("toAmount rounds to 2 decimals", () => {
  assert.equal(toAmount(10.129), 10.13);
  assert.equal(toAmount("4.555"), 4.56);
});

test("toAmount returns null for invalid values", () => {
  assert.equal(toAmount("abc"), null);
  assert.equal(toAmount(undefined), null);
});

test("positive and non-negative checks", () => {
  assert.equal(isPositiveAmount(1), true);
  assert.equal(isPositiveAmount(0), false);
  assert.equal(isNonNegativeAmount(0), true);
  assert.equal(isNonNegativeAmount(-1), false);
});

test("checkout split must match total", () => {
  assert.equal(isExactSplit(60, 40, 100), true);
  assert.equal(isExactSplit(60.005, 39.995, 100), true);
  assert.equal(isExactSplit(60, 39, 100), false);
});

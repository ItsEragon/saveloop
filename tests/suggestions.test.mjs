import test from "node:test";
import assert from "node:assert/strict";
import {
  parseBudgetToMinor,
  suggestPendingSlots,
} from "../src/lib/savings/suggestions.js";

const standardChallenge = {
  minimum_amount_minor: 100,
  increment_minor: 100,
  slot_count: 365,
};

function entry(slotNumber) {
  return { slot_number: slotNumber };
}

test("budget parsing is exact and rejects malformed or over-precise input", () => {
  assert.equal(parseBudgetToMinor("500", 2), 50000);
  assert.equal(parseBudgetToMinor(" 1.5 ", 2), 150);
  assert.equal(parseBudgetToMinor("1.50", 2), 150);
  assert.equal(parseBudgetToMinor("0.05", 2), 5);
  assert.equal(parseBudgetToMinor("500", 0), 500);
  assert.equal(parseBudgetToMinor("1.234", 2), null);
  assert.equal(parseBudgetToMinor("1.", 2), null);
  assert.equal(parseBudgetToMinor("", 2), null);
  assert.equal(parseBudgetToMinor("-5", 2), null);
  assert.equal(parseBudgetToMinor("abc", 2), null);
  assert.equal(parseBudgetToMinor("999999999999999999999999", 2), null);
});

test("suggestions fill the budget greedily with pending slots only", () => {
  const result = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [],
    budgetMinor: 50000,
  });
  assert.deepEqual(result.suggestions, [
    { slotNumber: 365, amountMinor: 36500 },
    { slotNumber: 135, amountMinor: 13500 },
  ]);
  assert.equal(result.totalMinor, 50000);
  assert.equal(result.remainingBudgetMinor, 0);
  assert.equal(result.pendingCount, 365);
  assert.equal(result.smallestPendingMinor, 100);
});

test("suggestions never reuse saved slots", () => {
  const result = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [entry(365), entry(135)],
    budgetMinor: 50000,
  });
  assert.equal(result.suggestions.some((item) => item.slotNumber === 365 || item.slotNumber === 135), false);
  assert.ok(result.totalMinor <= 50000);
  assert.equal(result.totalMinor, result.suggestions.reduce((sum, item) => sum + item.amountMinor, 0));
});

test("exact fits, small budgets and exhausted slots are handled calmly", () => {
  const exact = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [],
    budgetMinor: 5000,
  });
  assert.deepEqual(exact.suggestions, [{ slotNumber: 50, amountMinor: 5000 }]);
  assert.equal(exact.remainingBudgetMinor, 0);

  const tooSmall = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [],
    budgetMinor: 50,
  });
  assert.deepEqual(tooSmall.suggestions, []);
  assert.equal(tooSmall.totalMinor, 0);
  assert.equal(tooSmall.smallestPendingMinor, 100);

  const zero = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [],
    budgetMinor: 0,
  });
  assert.deepEqual(zero.suggestions, []);
  assert.equal(zero.totalMinor, 0);

  const used = new Set(Array.from({ length: 365 }, (_, index) => index + 1));
  const exhausted = suggestPendingSlots({
    challenge: standardChallenge,
    entries: [...used].map(entry),
    budgetMinor: 50000,
  });
  assert.deepEqual(exhausted.suggestions, []);
  assert.equal(exhausted.pendingCount, 0);
  assert.equal(exhausted.smallestPendingMinor, null);
});

test("duplicate pending amounts are suggested only once", () => {
  const flat = {
    minimum_amount_minor: 100,
    increment_minor: 0,
    slot_count: 5,
  };
  const result = suggestPendingSlots({
    challenge: flat,
    entries: [],
    budgetMinor: 300,
  });
  assert.equal(result.suggestions.length, 1);
  assert.equal(result.suggestions[0].amountMinor, 100);
  assert.equal(result.totalMinor, 100);
});

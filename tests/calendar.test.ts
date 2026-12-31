import test from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsToMonthKey,
  buildMonthGrid,
  formatFullDate,
  formatMonthLabel,
  monthKeyForDate,
  shiftDateByMonths,
} from "../src/lib/savings/calendar.js";

test("month navigation crosses year boundaries", () => {
  assert.equal(monthKeyForDate("2027-01-31"), "2027-01");
  assert.equal(addMonthsToMonthKey("2026-12", 1), "2027-01");
  assert.equal(addMonthsToMonthKey("2027-01", -1), "2026-12");
  assert.equal(addMonthsToMonthKey("2027-03", -13), "2026-02");
  assert.equal(addMonthsToMonthKey("bad", 1), null);
  assert.equal(addMonthsToMonthKey("2027-13", 1), null);
});

test("month grid covers six weeks and marks adjacent months", () => {
  const grid = buildMonthGrid("2027-01");
  assert.equal(grid.length, 42);
  assert.equal(grid[0].date, "2026-12-27");
  assert.equal(grid[0].inMonth, false);
  assert.equal(grid[5].date, "2027-01-01");
  assert.equal(grid[5].inMonth, true);
  assert.equal(grid[35].date, "2027-01-31");
  assert.equal(grid[35].inMonth, true);
  assert.equal(grid[41].date, "2027-02-06");
  assert.equal(grid[41].inMonth, false);
  assert.deepEqual(buildMonthGrid("nope"), []);
});

test("month grid handles leap years", () => {
  const february = buildMonthGrid("2028-02");
  assert.ok(february.some((cell) => cell.date === "2028-02-29" && cell.inMonth));
  assert.equal(february.some((cell) => cell.date === "2028-02-30"), false);
});

test("month shifting clamps days to the target month length", () => {
  assert.equal(shiftDateByMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(shiftDateByMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(shiftDateByMonths("2027-03-31", -1), "2027-02-28");
  assert.equal(shiftDateByMonths("2026-12-15", 1), "2027-01-15");
  assert.equal(shiftDateByMonths("bad", 1), null);
});

test("calendar labels are deterministic", () => {
  assert.equal(formatMonthLabel("2027-01", "en-IN"), "January 2027");
  assert.equal(formatFullDate("2027-01-01", "en-US"), "Friday, January 1, 2027");
  assert.equal(formatMonthLabel("bad"), "bad");
  assert.equal(formatFullDate("bad"), "bad");
});

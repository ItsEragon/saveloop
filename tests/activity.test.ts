import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSavingHeatmap,
  resolveHeatmapMonth,
  summarizeCompletion,
  summarizeStreaks,
} from "../src/lib/savings/activity.js";

const challenge = {
  start_date: "2027-01-01",
  end_date: "2027-12-31",
};

function entry(savedOn, amountMinor = 100) {
  return { saved_on: savedOn, amount_minor: amountMinor };
}

test("streaks count unique saving days and allow today or yesterday as the current anchor", () => {
  const entries = [
    entry("2027-01-01"),
    entry("2027-01-02"),
    entry("2027-01-02"),
    entry("2027-01-04"),
    entry("2027-01-05"),
    entry("2027-01-06"),
  ];

  const endingToday = summarizeStreaks({
    entries,
    challenge,
    today: "2027-01-06",
  });
  assert.equal(endingToday.currentStreak, 3);
  assert.equal(endingToday.longestStreak, 3);
  assert.equal(endingToday.currentEndDate, "2027-01-06");
  assert.equal(endingToday.savingDays, 5);

  const endingYesterday = summarizeStreaks({
    entries,
    challenge,
    today: "2027-01-07",
  });
  assert.equal(endingYesterday.currentStreak, 3);
  assert.equal(endingYesterday.currentEndDate, "2027-01-06");

  const missedDay = summarizeStreaks({
    entries,
    challenge,
    today: "2027-01-08",
  });
  assert.equal(missedDay.currentStreak, 0);
  assert.equal(missedDay.currentEndDate, null);
  assert.equal(missedDay.longestStreak, 3);
});

test("streaks ignore entries outside the challenge or after today", () => {
  const entries = [
    entry("2026-12-31"),
    entry("2027-01-01"),
    entry("2027-01-02"),
    entry("2027-01-05"),
    entry("2028-01-01"),
  ];

  const upcoming = summarizeStreaks({
    entries,
    challenge,
    today: "2026-12-29",
  });
  assert.deepEqual(upcoming, {
    currentStreak: 0,
    currentEndDate: null,
    longestStreak: 0,
    savingDays: 0,
  });

  const active = summarizeStreaks({
    entries,
    challenge,
    today: "2027-01-03",
  });
  assert.equal(active.currentStreak, 2);
  assert.equal(active.longestStreak, 2);
  assert.equal(active.savingDays, 2);

  const pastDue = summarizeStreaks({
    entries: [entry("2027-01-01"), entry("2027-01-02")],
    challenge,
    today: "2027-01-03",
  });
  assert.equal(pastDue.currentStreak, 2);
});

test("streaks split across month, year and leap-day boundaries", () => {
  const leapChallenge = {
    start_date: "2028-02-27",
    end_date: "2028-03-02",
  };
  const entries = [
    entry("2028-02-27"),
    entry("2028-02-28"),
    entry("2028-02-29"),
    entry("2028-03-01"),
  ];
  const streak = summarizeStreaks({
    entries,
    challenge: leapChallenge,
    today: "2028-03-01",
  });
  assert.equal(streak.currentStreak, 4);
  assert.equal(streak.longestStreak, 4);
});

test("undo removes the undone day from current and longest streaks", () => {
  const beforeUndo = [
    entry("2027-01-01"),
    entry("2027-01-02"),
    entry("2027-01-03"),
    entry("2027-01-04"),
  ];
  const afterUndo = beforeUndo.filter((item) => item.saved_on !== "2027-01-03");

  const before = summarizeStreaks({
    entries: beforeUndo,
    challenge,
    today: "2027-01-04",
  });
  assert.equal(before.currentStreak, 4);
  assert.equal(before.longestStreak, 4);
  assert.equal(before.savingDays, 4);

  const after = summarizeStreaks({
    entries: afterUndo,
    challenge,
    today: "2027-01-04",
  });
  assert.equal(after.currentStreak, 1);
  assert.equal(after.longestStreak, 2);
  assert.equal(after.savingDays, 3);
});

test("heatmap month resolution clamps to available challenge months", () => {
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2027-04-15", month: "2027-02" }),
    { month: "2027-02", previous: "2027-01", next: "2027-03" },
  );
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2027-04-15", month: undefined }),
    { month: "2027-04", previous: "2027-03", next: null },
  );
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2027-04-15", month: "2027-12" }),
    { month: "2027-04", previous: "2027-03", next: null },
  );
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2027-04-15", month: "bad" }),
    { month: "2027-04", previous: "2027-03", next: null },
  );
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2026-12-29", month: "2026-12" }),
    { month: "2027-01", previous: null, next: null },
  );
  assert.deepEqual(
    resolveHeatmapMonth({ challenge, today: "2028-02-01", month: "2027-12" }),
    { month: "2027-12", previous: "2027-11", next: null },
  );
});

test("heatmap returns monthly totals, saving days and relative intensity levels", () => {
  const entries = [
    entry("2027-01-01", 100),
    entry("2027-01-01", 100),
    entry("2027-01-02", 200),
    entry("2027-01-03", 300),
    entry("2027-01-04", 400),
    entry("2027-01-05", 1000),
    entry("2027-01-10", 500),
    entry("2027-02-01", 999),
  ];

  const heatmap = buildSavingHeatmap({
    entries,
    challenge,
    month: "2027-01",
    today: "2027-02-01",
  });

  assert.equal(heatmap.month, "2027-01");
  assert.equal(heatmap.cells.length, 42);
  assert.equal(heatmap.monthTotalMinor, 2600);
  assert.equal(heatmap.monthSavingDays, 6);
  assert.equal(heatmap.maxDailyMinor, 1000);

  const jan1 = heatmap.cells.find((cell) => cell.date === "2027-01-01")!;
  const jan2 = heatmap.cells.find((cell) => cell.date === "2027-01-02")!;
  const jan3 = heatmap.cells.find((cell) => cell.date === "2027-01-03")!;
  const jan4 = heatmap.cells.find((cell) => cell.date === "2027-01-04")!;
  const jan5 = heatmap.cells.find((cell) => cell.date === "2027-01-05")!;
  const jan6 = heatmap.cells.find((cell) => cell.date === "2027-01-06")!;
  assert.equal(jan1.amountMinor, 200);
  assert.equal(jan1.level, 1);
  assert.equal(jan2.level, 1);
  assert.equal(jan3.level, 2);
  assert.equal(jan4.level, 2);
  assert.equal(jan5.level, 4);
  assert.equal(jan6.level, 0);
  assert.ok(heatmap.cells.some((cell) => !cell.inMonth && cell.level === null));
});

test("heatmap handles empty months and months with no entries", () => {
  const empty = buildSavingHeatmap({
    entries: [],
    challenge,
    month: "2027-02",
    today: "2027-04-15",
  });
  assert.equal(empty.monthTotalMinor, 0);
  assert.equal(empty.monthSavingDays, 0);
  assert.equal(empty.maxDailyMinor, 0);
  assert.ok(empty.cells.filter((cell) => cell.inMonth).every((cell) => cell.level === 0));
  assert.equal(empty.cells.filter((cell) => cell.inMonth).length, 28);

  const leap = buildSavingHeatmap({
    entries: [],
    challenge: { start_date: "2028-02-01", end_date: "2028-02-29" },
    month: "2028-02",
    today: "2028-02-10",
  });
  assert.equal(leap.cells.filter((cell) => cell.inMonth).length, 29);
});

test("completion summary reports days taken, saving days and longest streak", () => {
  const completion = summarizeCompletion({
    entries: [
      entry("2027-01-01"),
      entry("2027-01-02"),
      entry("2027-01-02"),
      entry("2027-01-05"),
    ],
    challenge,
    today: "2027-01-05",
  });
  assert.equal(completion.daysTaken, 5);
  assert.equal(completion.savingDays, 3);
  assert.equal(completion.longestStreak, 2);
  assert.equal(completion.lastSavedOn, "2027-01-05");
});

test("completion days taken includes saves after the planned deadline", () => {
  const completion = summarizeCompletion({
    entries: [entry("2027-01-01"), entry("2027-01-05")],
    challenge: { start_date: "2027-01-01", end_date: "2027-01-03" },
    today: "2027-01-10",
  });
  assert.equal(completion.daysTaken, 5);
  assert.equal(completion.savingDays, 1);
  assert.equal(completion.lastSavedOn, "2027-01-05");
  assert.equal(
    summarizeCompletion({ entries: [], challenge, today: "2027-01-01" }).daysTaken,
    0,
  );
});

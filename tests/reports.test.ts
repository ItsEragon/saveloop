import test from "node:test";
import assert from "node:assert/strict";
import {
  CHART_RANGES,
  REPORT_PERIODS,
  buildPeriodCsv,
  buildProgressSeries,
  chartRangeLabel,
  chartWindow,
  daysBetweenDates,
  daysInclusive,
  parseChartRange,
  parseReportPeriod,
  periodEntries,
  periodLabel,
  periodNavigation,
  periodRange,
  resolveReportAnchor,
  shiftPeriod,
  summarizePace,
  summarizeReportPeriod,
} from "../src/lib/savings/reports.js";

const standardChallenge = {
  start_date: "2027-01-01",
  end_date: "2027-12-31",
  currency: "INR",
  currency_exponent: 2,
  minimum_amount_minor: 100,
  increment_minor: 100,
  slot_count: 365,
};

function makeEntry(savedOn, slotNumber, amountMinor, createdAt = `${savedOn}T10:00:00Z`) {
  return {
    saved_on: savedOn,
    slot_number: slotNumber,
    amount_minor: amountMinor,
    created_at: createdAt,
  };
}

test("report period and chart range parsing falls back safely", () => {
  assert.deepEqual(REPORT_PERIODS.map((item) => item.value), [
    "day",
    "week",
    "month",
    "quarter",
    "year",
  ]);
  assert.deepEqual(CHART_RANGES.map((item) => item.value), [
    "7d",
    "15d",
    "1m",
    "3m",
    "6m",
    "all",
  ]);
  assert.equal(parseReportPeriod("quarter"), "quarter");
  assert.equal(parseReportPeriod("bad"), "month");
  assert.equal(parseReportPeriod(undefined), "month");
  assert.equal(parseChartRange("3m"), "3m");
  assert.equal(parseChartRange("bad"), "all");
  assert.equal(parseChartRange(undefined), "all");
  assert.equal(chartRangeLabel("1m"), "Last month");
  assert.equal(chartRangeLabel("bad"), "Full challenge");
});

test("date gap helpers reject malformed dates and count inclusively", () => {
  assert.equal(daysBetweenDates("2027-01-01", "2027-01-01"), 0);
  assert.equal(daysBetweenDates("2027-01-01", "2027-01-31"), 30);
  assert.equal(daysBetweenDates("2028-02-28", "2028-03-01"), 2);
  assert.equal(daysInclusive("2027-01-01", "2027-01-31"), 31);
  assert.equal(daysInclusive("2027-01-02", "2027-01-01"), 0);
  assert.equal(daysBetweenDates("bad", "2027-01-01"), null);
  assert.equal(daysBetweenDates("2027-01-01", "2027-02-30"), null);
  assert.equal(daysInclusive("bad", "2027-01-01"), 0);
});

test("period ranges handle Monday weeks, leap months, quarters and years", () => {
  assert.deepEqual(periodRange("day", "2027-01-01"), {
    start: "2027-01-01",
    end: "2027-01-01",
  });
  assert.deepEqual(periodRange("week", "2027-01-01"), {
    start: "2026-12-28",
    end: "2027-01-03",
  });
  assert.deepEqual(periodRange("week", "2027-01-04"), {
    start: "2027-01-04",
    end: "2027-01-10",
  });
  assert.deepEqual(periodRange("month", "2027-01-15"), {
    start: "2027-01-01",
    end: "2027-01-31",
  });
  assert.deepEqual(periodRange("month", "2028-02-15"), {
    start: "2028-02-01",
    end: "2028-02-29",
  });
  assert.deepEqual(periodRange("quarter", "2027-02-15"), {
    start: "2027-01-01",
    end: "2027-03-31",
  });
  assert.deepEqual(periodRange("quarter", "2027-11-01"), {
    start: "2027-10-01",
    end: "2027-12-31",
  });
  assert.deepEqual(periodRange("year", "2027-07-01"), {
    start: "2027-01-01",
    end: "2027-12-31",
  });
  assert.equal(periodRange("month", "not-a-date"), null);
  assert.equal(periodRange("unknown" as any, "2027-01-01"), null);
});

test("period shifting and labels stay stable across boundaries", () => {
  assert.equal(shiftPeriod("day", "2027-01-01", -1), "2026-12-31");
  assert.equal(shiftPeriod("week", "2027-01-01", 1), "2027-01-04");
  assert.equal(shiftPeriod("month", "2027-01-01", 1), "2027-02-01");
  assert.equal(shiftPeriod("month", "2027-12-15", 1), "2028-01-01");
  assert.equal(shiftPeriod("quarter", "2027-02-15", 1), "2027-04-01");
  assert.equal(shiftPeriod("quarter", "2027-02-15", -1), "2026-10-01");
  assert.equal(shiftPeriod("year", "2027-07-01", -1), "2026-01-01");
  assert.equal(shiftPeriod("month", "bad", 1), null);

  assert.equal(periodLabel("day", "2027-01-01", "en-IN"), "Friday, 1 January 2027");
  assert.equal(periodLabel("week", "2027-01-01", "en-IN"), "28 Dec 2026 – 3 Jan 2027");
  assert.equal(periodLabel("month", "2027-01-01", "en-IN"), "January 2027");
  assert.equal(periodLabel("quarter", "2027-02-15", "en-IN"), "Q1 2027");
  assert.equal(periodLabel("year", "2027-02-15", "en-IN"), "2027");
  assert.equal(periodLabel("month", "bad", "en-IN"), "");
});

test("anchor resolution and navigation clamp to the challenge", () => {
  assert.equal(
    resolveReportAnchor({ challenge: standardChallenge, today: "2027-04-15", anchor: "2027-02-20" }),
    "2027-02-20",
  );
  assert.equal(
    resolveReportAnchor({ challenge: standardChallenge, today: "2027-04-15", anchor: "2026-01-01" }),
    "2027-01-01",
  );
  assert.equal(
    resolveReportAnchor({ challenge: standardChallenge, today: "2027-04-15", anchor: "2028-01-01" }),
    "2027-12-31",
  );
  assert.equal(
    resolveReportAnchor({ challenge: standardChallenge, today: "2026-12-29", anchor: "bad" }),
    "2027-01-01",
  );
  assert.equal(
    resolveReportAnchor({ challenge: standardChallenge, today: "2028-01-05", anchor: undefined }),
    "2027-12-31",
  );

  assert.deepEqual(
    periodNavigation({ challenge: standardChallenge, period: "month", anchor: "2027-01-15" }),
    { previous: null, next: "2027-02-01" },
  );
  assert.deepEqual(
    periodNavigation({ challenge: standardChallenge, period: "month", anchor: "2027-12-15" }),
    { previous: "2027-11-01", next: null },
  );
  assert.deepEqual(
    periodNavigation({ challenge: standardChallenge, period: "quarter", anchor: "2027-02-15" }),
    { previous: null, next: "2027-04-01" },
  );
  assert.deepEqual(
    periodNavigation({ challenge: standardChallenge, period: "week", anchor: "2027-01-01" }),
    { previous: null, next: "2027-01-04" },
  );
});

test("period summary counts multiple deposits once per saving day", () => {
  const entries = [
    makeEntry("2027-01-01", 1, 100),
    makeEntry("2027-01-01", 365, 36500),
    makeEntry("2027-01-03", 2, 200),
    makeEntry("2027-02-01", 3, 300),
  ];

  const summary = summarizeReportPeriod({
    challenge: standardChallenge,
    entries,
    period: "month",
    anchor: "2027-01-15",
    today: "2027-01-15",
  })!;

  assert.deepEqual(summary, {
    period: "month",
    anchor: "2027-01-15",
    periodStart: "2027-01-01",
    periodEnd: "2027-01-31",
    coveredStart: "2027-01-01",
    coveredEnd: "2027-01-31",
    elapsedDays: 15,
    totalMinor: 36800,
    entryCount: 3,
    uniqueSavingDays: 2,
    averagePerElapsedDayMinor: 2453,
    averagePerSavingDayMinor: 18400,
  });

  const daySummary = summarizeReportPeriod({
    challenge: standardChallenge,
    entries,
    period: "day",
    anchor: "2027-01-01",
    today: "2027-01-01",
  });
  assert.equal(daySummary!.totalMinor, 36600);
  assert.equal(daySummary!.entryCount, 2);
  assert.equal(daySummary!.uniqueSavingDays, 1);
  assert.equal(daySummary!.elapsedDays, 1);
  assert.equal(daySummary!.averagePerElapsedDayMinor, 36600);
  assert.equal(daySummary!.averagePerSavingDayMinor, 36600);
});

test("partial periods clip to challenge dates and include zero-deposit elapsed days", () => {
  const shortChallenge = {
    ...standardChallenge,
    start_date: "2027-01-10",
    end_date: "2027-01-20",
    slot_count: 11,
  };
  const entries = [
    makeEntry("2027-01-09", 1, 100),
    makeEntry("2027-01-10", 2, 200),
    makeEntry("2027-01-12", 3, 300),
    makeEntry("2027-01-21", 4, 400),
  ];

  const partial = summarizeReportPeriod({
    challenge: shortChallenge,
    entries,
    period: "month",
    anchor: "2027-01-15",
    today: "2027-01-12",
  });
  assert.equal(partial!.periodStart, "2027-01-01");
  assert.equal(partial!.periodEnd, "2027-01-31");
  assert.equal(partial!.coveredStart, "2027-01-10");
  assert.equal(partial!.coveredEnd, "2027-01-20");
  assert.equal(partial!.elapsedDays, 3);
  assert.equal(partial!.totalMinor, 500);
  assert.equal(partial!.entryCount, 2);
  assert.equal(partial!.uniqueSavingDays, 2);
  assert.equal(partial!.averagePerElapsedDayMinor, 167);
  assert.equal(partial!.averagePerSavingDayMinor, 250);

  const upcoming = summarizeReportPeriod({
    challenge: { ...shortChallenge, start_date: "2027-02-01", end_date: "2027-02-10" },
    entries: [],
    period: "month",
    anchor: "2027-02-01",
    today: "2027-01-29",
  });
  assert.equal(upcoming!.elapsedDays, 0);
  assert.equal(upcoming!.averagePerElapsedDayMinor, null);
  assert.equal(upcoming!.averagePerSavingDayMinor, null);

  const future = summarizeReportPeriod({
    challenge: shortChallenge,
    entries,
    period: "month",
    anchor: "2027-02-15",
    today: "2027-01-12",
  });
  assert.equal(future!.totalMinor, 0);
  assert.equal(future!.elapsedDays, 0);
  assert.equal(future!.averagePerElapsedDayMinor, null);
  assert.equal(future!.averagePerSavingDayMinor, null);
});

test("week and quarter boundaries keep entries in the right period", () => {
  const entries = [
    makeEntry("2027-01-03", 1, 100),
    makeEntry("2027-01-04", 2, 200),
    makeEntry("2027-03-31", 3, 300),
    makeEntry("2027-04-01", 4, 400),
  ];

  const firstWeek = periodEntries({
    challenge: standardChallenge,
    entries,
    period: "week",
    anchor: "2027-01-03",
  });
  const secondWeek = periodEntries({
    challenge: standardChallenge,
    entries,
    period: "week",
    anchor: "2027-01-04",
  });
  assert.deepEqual(firstWeek.map((entry) => entry.saved_on), ["2027-01-03"]);
  assert.deepEqual(secondWeek.map((entry) => entry.saved_on), ["2027-01-04"]);

  const q1 = periodEntries({
    challenge: standardChallenge,
    entries,
    period: "quarter",
    anchor: "2027-02-15",
  });
  const q2 = periodEntries({
    challenge: standardChallenge,
    entries,
    period: "quarter",
    anchor: "2027-04-01",
  });
  assert.deepEqual(q1.map((entry) => entry.saved_on), ["2027-01-03", "2027-01-04", "2027-03-31"]);
  assert.deepEqual(q2.map((entry) => entry.saved_on), ["2027-04-01"]);
  assert.deepEqual(periodEntries({ challenge: standardChallenge, entries, period: "bad" as any, anchor: "2027-01-01" }), []);
});

test("pace uses inclusive elapsed days and handles upcoming, rounding and past due", () => {
  const shortChallenge = {
    ...standardChallenge,
    start_date: "2027-01-01",
    end_date: "2027-01-10",
    slot_count: 10,
  };

  const upcoming = summarizePace({
    challenge: shortChallenge,
    entries: [],
    today: "2026-12-29",
  });
  assert.equal(upcoming!.targetMinor, 5500);
  assert.equal(upcoming!.totalDays, 10);
  assert.equal(upcoming!.elapsedDays, 0);
  assert.equal(upcoming!.paceTargetMinor, 0);
  assert.equal(upcoming!.remainingDays, 10);
  assert.equal(upcoming!.requiredDailyMinor, 550);
  assert.equal(upcoming!.upcoming, true);
  assert.equal(upcoming!.pastDue, false);
  assert.equal(upcoming!.asOfDate, "2027-01-01");

  const active = summarizePace({
    challenge: shortChallenge,
    entries: [makeEntry("2027-01-02", 1, 2000)],
    today: "2027-01-02",
  });
  assert.equal(active.elapsedDays, 2);
  assert.equal(active.paceTargetMinor, 1100);
  assert.equal(active.paceDeltaMinor, 900);
  assert.equal(active.remainingMinor, 3500);
  assert.equal(active.remainingDays, 9);
  assert.equal(active.requiredDailyMinor, 389);
  assert.equal(active.upcoming, false);
  assert.equal(active.pastDue, false);
  assert.equal(active.asOfDate, "2027-01-02");

  const pastDue = summarizePace({
    challenge: shortChallenge,
    entries: [makeEntry("2027-01-01", 1, 1100)],
    today: "2027-01-11",
  });
  assert.equal(pastDue.elapsedDays, 10);
  assert.equal(pastDue.paceTargetMinor, 5500);
  assert.equal(pastDue.paceDeltaMinor, -4400);
  assert.equal(pastDue.remainingMinor, 4400);
  assert.equal(pastDue.remainingDays, 0);
  assert.equal(pastDue.requiredDailyMinor, null);
  assert.equal(pastDue.pastDue, true);
  assert.equal(pastDue.asOfDate, "2027-01-10");

  const complete = summarizePace({
    challenge: shortChallenge,
    entries: [makeEntry("2027-01-01", 1, 5500)],
    today: "2027-01-11",
  });
  assert.equal(complete.remainingMinor, 0);
  assert.equal(complete.requiredDailyMinor, 0);

  const standard = summarizePace({
    challenge: standardChallenge,
    entries: [],
    today: "2027-01-01",
  });
  assert.equal(standard.targetMinor, 6679500);
  assert.equal(standard.totalDays, 365);
  assert.equal(standard.elapsedDays, 1);
  assert.equal(standard.paceTargetMinor, 18300);
  assert.equal(standard.requiredDailyMinor, 18300);
});

test("chart windows clamp to challenge dates and trailing months", () => {
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "all" }), {
    start: "2027-01-01",
    end: "2027-04-15",
    range: "all",
    label: "Full challenge",
    isAll: true,
  });
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "7d" }), {
    start: "2027-04-09",
    end: "2027-04-15",
    range: "7d",
    label: "Last 7 days",
    isAll: false,
  });
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "15d" }), {
    start: "2027-04-01",
    end: "2027-04-15",
    range: "15d",
    label: "Last 15 days",
    isAll: false,
  });
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "1m" }), {
    start: "2027-03-16",
    end: "2027-04-15",
    range: "1m",
    label: "Last month",
    isAll: false,
  });
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "3m" }), {
    start: "2027-01-16",
    end: "2027-04-15",
    range: "3m",
    label: "Last 3 months",
    isAll: false,
  });
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2027-04-15", range: "6m" }), {
    start: "2027-01-01",
    end: "2027-04-15",
    range: "6m",
    label: "Last 6 months",
    isAll: false,
  });
  assert.equal(chartWindow({ challenge: standardChallenge, today: "2027-01-03", range: "7d" }).start, "2027-01-01");
  assert.deepEqual(chartWindow({ challenge: standardChallenge, today: "2028-02-01", range: "7d" }), {
    start: "2027-12-25",
    end: "2027-12-31",
    range: "7d",
    label: "Last 7 days",
    isAll: false,
  });
  assert.equal(chartWindow({ challenge: standardChallenge, today: "2027-03-31", range: "1m" }).start, "2027-03-01");
});

test("all-range chart series carries cumulative savings and linear pace", () => {
  const entries = [
    makeEntry("2027-01-01", 1, 100),
    makeEntry("2027-01-01", 365, 36500),
    makeEntry("2027-01-03", 2, 200),
    makeEntry("2027-12-31", 3, 300),
  ];
  const series = buildProgressSeries({
    challenge: standardChallenge,
    entries,
    today: "2027-01-05",
    range: "all",
  });

  assert.equal(series.range, "all");
  assert.equal(series.isAll, true);
  assert.equal(series.start, "2027-01-01");
  assert.equal(series.end, "2027-01-05");
  assert.equal(series.points.length, 5);
  assert.deepEqual(series.points.map((point) => point.date), [
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
    "2027-01-04",
    "2027-01-05",
  ]);
  assert.deepEqual(series.points.map((point) => point.dailyMinor), [36600, 0, 200, 0, 0]);
  assert.deepEqual(series.points.map((point) => point.cumulativeMinor), [36600, 36600, 36800, 36800, 36800]);
  assert.deepEqual(series.points.map((point) => point.paceMinor), [18300, 36600, 54900, 73200, 91500]);
  assert.equal(series.totalMinor, 36800);
  assert.equal(series.targetMinor, 6679500);
  assert.equal(series.maxValueMinor, 6679500);
});

test("short-range chart series resets cumulative inside the window", () => {
  const entries = [
    makeEntry("2027-01-01", 1, 100),
    makeEntry("2027-01-09", 2, 500),
    makeEntry("2027-01-10", 3, 250),
    makeEntry("2027-01-10", 4, 350),
    makeEntry("2027-01-15", 5, 50),
    makeEntry("2027-01-16", 6, 999),
  ];
  const series = buildProgressSeries({
    challenge: standardChallenge,
    entries,
    today: "2027-01-15",
    range: "7d",
  });

  assert.equal(series.range, "7d");
  assert.equal(series.isAll, false);
  assert.equal(series.start, "2027-01-09");
  assert.equal(series.end, "2027-01-15");
  assert.deepEqual(series.points.map((point) => point.date), [
    "2027-01-09",
    "2027-01-10",
    "2027-01-11",
    "2027-01-12",
    "2027-01-13",
    "2027-01-14",
    "2027-01-15",
  ]);
  assert.deepEqual(series.points.map((point) => point.dailyMinor), [500, 600, 0, 0, 0, 0, 50]);
  assert.deepEqual(series.points.map((point) => point.cumulativeMinor), [500, 1100, 1100, 1100, 1100, 1100, 1150]);
  assert.ok(series.points.every((point) => point.paceMinor === null));
  assert.equal(series.totalMinor, 1150);
  assert.equal(series.maxValueMinor, 1150);
});

test("upcoming challenges produce a single start point", () => {
  const series = buildProgressSeries({
    challenge: standardChallenge,
    entries: [],
    today: "2026-12-29",
    range: "all",
  });
  assert.equal(series.start, "2027-01-01");
  assert.equal(series.end, "2027-01-01");
  assert.equal(series.points.length, 1);
  assert.equal(series.points[0].dailyMinor, 0);
  assert.equal(series.points[0].cumulativeMinor, 0);
  assert.equal(series.points[0].paceMinor, 18300);
  assert.equal(series.totalMinor, 0);
});

test("CSV applies period boundaries, sorting and exact decimal formatting", () => {
  const entries = [
    makeEntry("2027-01-03", 2, 200, "2027-01-03T10:00:00Z"),
    makeEntry("2027-01-01", 1, 100, "2027-01-01T10:00:00Z"),
    makeEntry("2027-01-01", 365, 36500, "2027-01-01T09:00:00Z"),
    makeEntry("2027-02-01", 3, 300, "2027-02-01T10:00:00Z"),
  ];

  const csv = buildPeriodCsv({
    challenge: standardChallenge,
    entries,
    period: "month",
    anchor: "2027-01-15",
  });
  assert.equal(
    csv,
    [
      "saved_on,slot_number,amount,currency,recorded_at",
      "2027-01-01,365,365.00,INR,2027-01-01T09:00:00Z",
      "2027-01-01,1,1.00,INR,2027-01-01T10:00:00Z",
      "2027-01-03,2,2.00,INR,2027-01-03T10:00:00Z",
      "",
    ].join("\r\n"),
  );

  const empty = buildPeriodCsv({
    challenge: standardChallenge,
    entries: [],
    period: "month",
    anchor: "2027-01-15",
  });
  assert.equal(empty, "saved_on,slot_number,amount,currency,recorded_at\r\n");

  const zeroExponent = buildPeriodCsv({
    challenge: { ...standardChallenge, currency: "JPY", currency_exponent: 0 },
    entries: [makeEntry("2027-01-02", 1, 1234)],
    period: "day",
    anchor: "2027-01-02",
  });
  assert.match(zeroExponent, /2027-01-02,1,1234,JPY,/);

  const threeExponent = buildPeriodCsv({
    challenge: { ...standardChallenge, currency: "KWD", currency_exponent: 3 },
    entries: [makeEntry("2027-01-02", 1, 12345)],
    period: "day",
    anchor: "2027-01-02",
  });
  assert.match(threeExponent, /2027-01-02,1,12\.345,KWD,/);

  const small = buildPeriodCsv({
    challenge: standardChallenge,
    entries: [
      makeEntry("2027-01-02", 1, 5, '2027-01-02T10:00:00Z,"quoted"'),
    ],
    period: "day",
    anchor: "2027-01-02",
  });
  assert.match(small, /2027-01-02,1,0\.05,INR,"2027-01-02T10:00:00Z,""quoted"""/);
});

test("summary, savings days and pace recalculate after undo", () => {
  const beforeUndo = [
    makeEntry("2027-01-01", 1, 100),
    makeEntry("2027-01-03", 2, 200),
    makeEntry("2027-01-03", 3, 300),
  ];
  const afterUndo = beforeUndo.filter((entry) => entry.slot_number !== 3);

  const summaryBefore = summarizeReportPeriod({
    challenge: standardChallenge,
    entries: beforeUndo,
    period: "week",
    anchor: "2027-01-03",
    today: "2027-01-03",
  });
  assert.equal(summaryBefore!.totalMinor, 600);
  assert.equal(summaryBefore!.entryCount, 3);
  assert.equal(summaryBefore!.uniqueSavingDays, 2);
  assert.equal(summaryBefore!.averagePerSavingDayMinor, 300);

  const summaryAfter = summarizeReportPeriod({
    challenge: standardChallenge,
    entries: afterUndo,
    period: "week",
    anchor: "2027-01-03",
    today: "2027-01-03",
  });
  assert.equal(summaryAfter!.totalMinor, 300);
  assert.equal(summaryAfter!.entryCount, 2);
  assert.equal(summaryAfter!.uniqueSavingDays, 2);

  const paceBefore = summarizePace({
    challenge: standardChallenge,
    entries: beforeUndo,
    today: "2027-01-03",
  });
  const paceAfter = summarizePace({
    challenge: standardChallenge,
    entries: afterUndo,
    today: "2027-01-03",
  });
  assert.equal(paceBefore.totalSavedMinor, 600);
  assert.equal(paceAfter.totalSavedMinor, 300);
  assert.equal(paceBefore.paceDeltaMinor - paceAfter.paceDeltaMinor, 300);
});

test("CSV and period summary share the same effective dates", () => {
  const entries = [
    makeEntry("2027-01-03", 1, 100),
    makeEntry("2027-03-31", 2, 200),
    makeEntry("2027-04-01", 3, 400),
  ];

  for (const [period, anchor, expectedTotal, expectedRows] of [
    ["week", "2027-01-03", 100, 1],
    ["quarter", "2027-02-15", 300, 2],
    ["quarter", "2027-04-01", 400, 1],
    ["day", "2027-03-31", 200, 1],
  ] as Array<[any, string, number, number]>) {
    const summary = summarizeReportPeriod({
      challenge: standardChallenge,
      entries,
      period,
      anchor,
      today: "2027-04-15",
    })!;
    const csvRows = buildPeriodCsv({
      challenge: standardChallenge,
      entries,
      period,
      anchor,
    }).trim().split("\r\n");
    assert.equal(summary.totalMinor, expectedTotal);
    assert.equal(summary.entryCount, expectedRows);
    assert.equal(csvRows.length - 1, expectedRows);
  }
});

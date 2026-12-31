import test from "node:test";
import assert from "node:assert/strict";
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  getCurrency,
  localeForCurrency,
} from "../src/lib/savings/currency.js";
import {
  addDaysToDateString,
  endDateForStart,
  formatSavedDate,
  isValidDateString,
  localDateInTimeZone,
  resolveStartDate,
} from "../src/lib/savings/dates.js";
import {
  challengeStatusCode,
  formatPercent,
  slotAmountMinor,
  summarizeChallenge,
  totalTargetMinor,
} from "../src/lib/savings/calculations.js";
import {
  isUuid,
  parseIntegerField,
  validateChallengeSetup,
} from "../src/lib/validation/challenge.js";
import { getTimeZoneChoices } from "../src/lib/savings/timezones.js";

const challenge = {
  minimum_amount_minor: 100,
  increment_minor: 100,
  slot_count: 365,
  start_date: "2027-01-01",
  end_date: "2027-12-31",
  archived_at: null,
};

test("supported currencies expose ISO code, exponent and deterministic locale", () => {
  assert.deepEqual(SUPPORTED_CURRENCIES.map((c) => c.code), ["INR", "USD", "EUR", "GBP"]);
  assert.equal(getCurrency("INR")!.exponent, 2);
  assert.equal(getCurrency("JPY"), null);
  assert.equal(localeForCurrency("GBP"), "en-GB");
});

test("money formatting uses minor units and no unnecessary decimals", () => {
  assert.equal(formatMoney(100, "INR"), "₹1");
  assert.equal(formatMoney(105, "INR"), "₹1.05");
  assert.equal(formatMoney(6679500, "INR"), "₹66,795");
  assert.equal(formatMoney(6679500, "USD"), "$66,795");
  assert.equal(formatMoney(6679500, "EUR"), "€66,795");
  assert.equal(formatMoney(6679500, "GBP"), "£66,795");
  assert.equal(formatMoney(100, "JPY"), "100");
});

test("standard template arithmetic stays exact", () => {
  assert.equal(slotAmountMinor(100, 100, 1), 100);
  assert.equal(slotAmountMinor(100, 100, 37), 3700);
  assert.equal(slotAmountMinor(100, 100, 365), 36500);
  assert.equal(totalTargetMinor(100, 100, 365), 6679500);
});

test("challenge summary derives totals and bounded percentage from entries", () => {
  const empty = summarizeChallenge(challenge, []);
  assert.deepEqual(empty, {
    targetMinor: 6679500,
    totalSavedMinor: 0,
    completedSlots: 0,
    remainingSlots: 365,
    remainingMinor: 6679500,
    percent: 0,
  });

  const partial = summarizeChallenge(challenge, [
    { amount_minor: 100, slot_number: 1 },
    { amount_minor: 36500, slot_number: 365 },
  ]);
  assert.equal(partial.totalSavedMinor, 36600);
  assert.equal(partial.completedSlots, 2);
  assert.equal(partial.remainingSlots, 363);
  assert.equal(partial.remainingMinor, 6679500 - 36600);
  assert.ok(partial.percent > 0 && partial.percent < 1);
});

test("percentage labels handle tiny, rounded and complete values", () => {
  assert.equal(formatPercent(0), "0%");
  assert.equal(formatPercent(0.001), "<0.1%");
  assert.equal(formatPercent(3.25), "3.3%");
  assert.equal(formatPercent(12), "12%");
  assert.equal(formatPercent(100), "100%");
});

test("date strings validate real calendar dates including leap day", () => {
  assert.equal(isValidDateString("2027-01-01"), true);
  assert.equal(isValidDateString("2028-02-29"), true);
  assert.equal(isValidDateString("2027-02-29"), false);
  assert.equal(isValidDateString("2027-13-01"), false);
  assert.equal(isValidDateString("2027-1-1"), false);
  assert.equal(isValidDateString(""), false);
});

test("standard challenge end date is 364 days after start", () => {
  assert.equal(addDaysToDateString("2027-01-01", 364), "2027-12-31");
  assert.equal(endDateForStart("2027-01-01"), "2027-12-31");
  assert.equal(endDateForStart("2028-01-01"), "2028-12-30");
  assert.equal(endDateForStart("not-a-date"), null);
});

test("challenge-local date respects midnight boundaries", () => {
  assert.equal(
    localDateInTimeZone("Asia/Kolkata", new Date("2028-02-28T18:29:59Z")),
    "2028-02-28",
  );
  assert.equal(
    localDateInTimeZone("Asia/Kolkata", new Date("2028-02-28T18:30:00Z")),
    "2028-02-29",
  );
  assert.equal(formatSavedDate("2027-01-01", "en-IN"), "1 Jan 2027");
});

test("start date follows today until the user picks a date", () => {
  assert.equal(resolveStartDate("2026-12-29", "2026-12-30", true), "2026-12-30");
  assert.equal(resolveStartDate("2026-12-29", "2026-12-28", true), "2026-12-28");
  assert.equal(resolveStartDate("2027-01-05", "2026-12-30", false), "2027-01-05");
  assert.equal(resolveStartDate("2026-12-29", "2026-12-30", false), "2026-12-30");
});

test("challenge status distinguishes upcoming, active, past-due, completed and archived", () => {
  assert.equal(challengeStatusCode(challenge, "2026-12-28", 0), "upcoming");
  assert.equal(challengeStatusCode(challenge, "2027-01-01", 0), "active");
  assert.equal(challengeStatusCode(challenge, "2027-12-31", 0), "active");
  assert.equal(challengeStatusCode(challenge, "2028-01-01", 0), "past-due");
  assert.equal(challengeStatusCode(challenge, "2027-06-01", 365), "completed");
  assert.equal(challengeStatusCode({ ...challenge, archived_at: "2027-06-01T00:00:00Z" }, "2027-06-02", 0), "archived");
});

test("setup validation trims values and rejects bad inputs", () => {
  const valid = validateChallengeSetup(
    {
      name: "  My 2027 Challenge  ",
      currency: "INR",
      timezone: " Asia/Kolkata ",
      startDate: "2027-01-01",
    },
    { today: "2026-12-29" },
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.values.name, "My 2027 Challenge");
  assert.equal(valid.values.timezone, "Asia/Kolkata");

  const todayAllowed = validateChallengeSetup(
    {
      name: "Starts today",
      currency: "INR",
      timezone: "Asia/Kolkata",
      startDate: "2026-12-29",
    },
    { today: "2026-12-29" },
  );
  assert.equal(todayAllowed.valid, true);

  const past = validateChallengeSetup(
    {
      name: "Past challenge",
      currency: "INR",
      timezone: "Asia/Kolkata",
      startDate: "2026-12-28",
    },
    { today: "2026-12-29" },
  );
  assert.equal(past.valid, false);
  assert.match(past.errors.startDate ?? "", /past/);

  for (const [field, value] of [
    ["name", "   "],
    ["name", "x".repeat(81)],
    ["currency", "JPY"],
    ["timezone", "Invalid/Zone"],
    ["startDate", "2027-02-29"],
  ]) {
    const invalid = validateChallengeSetup(
      {
        name: "Valid",
        currency: "INR",
        timezone: "Asia/Kolkata",
        startDate: "2027-01-01",
        [field]: value,
      },
      { today: "2026-12-29" },
    );
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors[field]);
  }
});

test("timezone choices include GMT offsets and common search aliases", () => {
  const choices = getTimeZoneChoices("Asia/Kolkata", new Date("2027-01-01T00:00:00Z"));
  const kolkata = choices.find((choice) => choice.value === "Asia/Kolkata");
  assert.ok(kolkata);
  assert.match(kolkata.label, /^Asia\/Kolkata \(GMT\+5:30\)$/);
  assert.match(kolkata.keywords, /India/);
  assert.ok(choices.some((choice) => choice.value === "UTC"));
  assert.equal(choices.some((choice) => choice.value === "Asia/Calcutta"), false);
  assert.equal(new Set(choices.map((choice) => choice.value)).size, choices.length);
});

test("server action field parsers reject malformed hidden inputs", () => {
  assert.equal(isUuid("93f9b5db-2f65-4f5a-a237-f8e1f2cdae8b"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(parseIntegerField("7", { min: 1, max: 365 }), 7);
  assert.equal(parseIntegerField("0", { min: 1, max: 365 }), null);
  assert.equal(parseIntegerField("1.5", { min: 1, max: 365 }), null);
  assert.equal(parseIntegerField("-1", { min: 0 }), null);
  assert.equal(parseIntegerField("5", { min: 0, max: 4 }), null);
  assert.equal(parseIntegerField(" 5 ", { min: 0, max: 10 }), 5);
  assert.equal(parseIntegerField(undefined, { min: 0 }), null);
});

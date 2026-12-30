import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_BACKUP_BYTES,
  buildBackupDocument,
  parseBackupText,
  validateBackupDocument,
} from "../src/lib/savings/backup.js";

function makeChallenge(overrides: Record<string, any> = {}) {
  return {
    id: overrides.id ?? "challenge-1",
    name: "30-Day Savings Challenge",
    template_key: "starter_30",
    template_version: 1,
    currency: "INR",
    currency_exponent: 2,
    timezone: "Asia/Kolkata",
    start_date: "2026-01-01",
    end_date: "2026-01-30",
    minimum_amount_minor: 100,
    increment_minor: 100,
    slot_count: 30,
    origin_key: "initial",
    archived_at: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const profile = {
  display_name: "Asha",
  preferred_currency: "INR",
  timezone: "Asia/Kolkata",
  locale: "en-IN",
};

const entries = [
  {
    slot_number: 5,
    amount_minor: 500,
    saved_on: "2026-01-06",
    created_at: "2026-01-06T18:29:00.000Z",
  },
  {
    slot_number: 1,
    amount_minor: 100,
    saved_on: "2026-01-05",
    created_at: "2026-01-05T18:29:00.000Z",
  },
];

const now = new Date("2026-12-29T12:00:00.000Z");

test("backup document exports all challenges with active index and sorted entries", () => {
  const second = makeChallenge({
    id: "challenge-2",
    name: "90-Day Savings Challenge",
    template_key: "stretch_90",
    end_date: "2026-03-31",
    slot_count: 90,
    origin_key: null,
    created_at: "2026-02-01T00:00:00.000Z",
  });
  const document = buildBackupDocument({
    profile,
    challenges: [
      { challenge: makeChallenge(), entries },
      { challenge: second, entries: [] },
    ],
    activeChallengeId: "challenge-2",
    exportedAt: now,
  });

  assert.equal(document.format, BACKUP_FORMAT);
  assert.equal(document.version, BACKUP_VERSION);
  assert.equal(document.active_challenge_index, 1);
  assert.equal(document.challenges.length, 2);
  assert.deepEqual(document.challenges[0].entries.map((entry) => entry.slot_number), [1, 5]);

  const result = validateBackupDocument(document, { now });
  assert.equal(result.valid, true);
  assert.equal(result.value.challenges.length, 2);
  assert.equal(result.value.challenges[1].template_key, "stretch_90");
  assert.equal(result.value.active_challenge_index, 1);
});

test("backup text parsing accepts a legacy version 1 backup and rejects malformed or oversized files", () => {
  const legacy = {
    format: BACKUP_FORMAT,
    version: 1,
    exported_at: now.toISOString(),
    profile,
    challenges: [
      {
        name: "My Savings Challenge",
        template_key: "standard",
        template_version: 1,
        currency: "INR",
        currency_exponent: 2,
        timezone: "Asia/Kolkata",
        start_date: "2026-01-01",
        end_date: "2026-12-31",
        minimum_amount_minor: 100,
        increment_minor: 100,
        slot_count: 365,
        origin_key: "initial",
        archived_at: null,
        created_at: "2026-01-01T00:00:00.000Z",
        entries: [],
      },
    ],
  };
  const parsed = parseBackupText(JSON.stringify(legacy), { now });
  assert.equal(parsed.valid, true);
  assert.equal(parsed.value.version, 2);
  assert.equal(parsed.value.active_challenge_index, 0);
  assert.equal(parseBackupText("not json", { now }).valid, false);
  assert.equal(parseBackupText("", { now }).valid, false);
  assert.equal(parseBackupText(" ".repeat(MAX_BACKUP_BYTES + 1), { now }).valid, false);
});

test("backup validator rejects invalid versions, templates, dates, amounts and active selection", () => {
  const base = buildBackupDocument({
    profile,
    challenges: [{ challenge: makeChallenge(), entries }],
    activeChallengeId: "challenge-1",
    exportedAt: now,
  });
  const clone = () => structuredClone(base);

  const wrongVersion = clone();
  wrongVersion.version = 3;
  assert.equal(validateBackupDocument(wrongVersion, { now }).valid, false);

  const wrongFormat = clone();
  wrongFormat.format = "other";
  assert.equal(validateBackupDocument(wrongFormat, { now }).valid, false);

  const wrongTemplate = clone();
  wrongTemplate.challenges[0].template_key = "custom";
  assert.equal(validateBackupDocument(wrongTemplate, { now }).valid, false);

  const mismatchedSlots = clone();
  mismatchedSlots.challenges[0].slot_count = 365;
  assert.equal(validateBackupDocument(mismatchedSlots, { now }).valid, false);

  const wrongAmount = clone();
  wrongAmount.challenges[0].entries[0].amount_minor = 200;
  assert.equal(validateBackupDocument(wrongAmount, { now }).valid, false);

  const duplicate = clone();
  duplicate.challenges[0].entries[1].slot_number = 1;
  assert.equal(validateBackupDocument(duplicate, { now }).valid, false);

  const mismatchedDate = clone();
  mismatchedDate.challenges[0].entries[0].saved_on = "2026-01-04";
  assert.equal(validateBackupDocument(mismatchedDate, { now }).valid, false);

  const futureTimestamp = clone();
  futureTimestamp.challenges[0].entries[0].created_at = "2027-01-01T00:00:00.000Z";
  assert.equal(validateBackupDocument(futureTimestamp, { now }).valid, false);

  const badStart = clone();
  badStart.challenges[0].start_date = "2026-02-30";
  assert.equal(validateBackupDocument(badStart, { now }).valid, false);

  const noChallenges = clone();
  noChallenges.challenges = [];
  assert.equal(validateBackupDocument(noChallenges, { now }).valid, false);

  const badActive = clone();
  badActive.active_challenge_index = 2;
  assert.equal(validateBackupDocument(badActive, { now }).valid, false);

  const duplicateInitial = clone();
  duplicateInitial.challenges.push(structuredClone(duplicateInitial.challenges[0]));
  assert.equal(validateBackupDocument(duplicateInitial, { now }).valid, false);

  const beforeStart = clone();
  beforeStart.challenges[0].entries[0].created_at = "2025-12-31T18:29:00.000Z";
  beforeStart.challenges[0].entries[0].saved_on = "2026-01-01";
  assert.equal(validateBackupDocument(beforeStart, { now }).valid, false);
});

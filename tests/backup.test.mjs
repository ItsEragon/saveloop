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

const challenge = {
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
};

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

test("backup document round-trips through the validator with sorted entries", () => {
  const document = buildBackupDocument({
    profile,
    challenge,
    entries,
    exportedAt: now,
  });

  assert.equal(document.format, BACKUP_FORMAT);
  assert.equal(document.version, BACKUP_VERSION);
  assert.equal(document.exported_at, now.toISOString());
  assert.deepEqual(document.challenges[0].entries.map((entry) => entry.slot_number), [1, 5]);

  const result = validateBackupDocument(document, { now });
  assert.equal(result.valid, true);
  assert.equal(result.value.profile.display_name, "Asha");
  assert.equal(result.value.challenges[0].entries.length, 2);
});

test("backup text parsing reports malformed and oversized files", () => {
  const valid = JSON.stringify(buildBackupDocument({ profile, challenge, entries, exportedAt: now }));
  assert.equal(parseBackupText(valid, { now }).valid, true);
  assert.equal(parseBackupText("not json", { now }).valid, false);
  assert.equal(parseBackupText("", { now }).valid, false);
  assert.equal(parseBackupText(" ".repeat(MAX_BACKUP_BYTES + 1), { now }).valid, false);
});

test("backup validator rejects invalid versions, templates, dates and amounts", () => {
  const base = buildBackupDocument({ profile, challenge, entries, exportedAt: now });
  const clone = () => structuredClone(base);

  const wrongVersion = clone();
  wrongVersion.version = 2;
  assert.equal(validateBackupDocument(wrongVersion, { now }).valid, false);

  const wrongFormat = clone();
  wrongFormat.format = "other";
  assert.equal(validateBackupDocument(wrongFormat, { now }).valid, false);

  const wrongTemplate = clone();
  wrongTemplate.challenges[0].template_key = "custom";
  assert.equal(validateBackupDocument(wrongTemplate, { now }).valid, false);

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

  const twoChallenges = clone();
  twoChallenges.challenges.push(structuredClone(twoChallenges.challenges[0]));
  assert.equal(validateBackupDocument(twoChallenges, { now }).valid, false);

  const beforeStart = clone();
  beforeStart.challenges[0].entries[0].created_at = "2025-12-31T18:29:00.000Z";
  beforeStart.challenges[0].entries[0].saved_on = "2026-01-01";
  assert.equal(validateBackupDocument(beforeStart, { now }).valid, false);
});

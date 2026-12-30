import test from "node:test";
import assert from "node:assert/strict";
import {
  formatAccountDate,
  getAccountName,
  getGreetingName,
  getNameInitial,
  normalizeDisplayName,
} from "../src/lib/savings/account.js";

test("account names prefer the saved display name and fall back to Google metadata", () => {
  assert.equal(
    getAccountName({
      displayName: "  Asha   K  ",
      userMetadata: { full_name: "Asha Kumari", given_name: "Asha" },
    }),
    "Asha K",
  );
  assert.equal(getAccountName({ userMetadata: { given_name: "Asha", full_name: "Asha Kumari" } }), "Asha");
  assert.equal(getAccountName({ userMetadata: { full_name: "Asha Kumari" } }), "Asha Kumari");
  assert.equal(getAccountName({ userMetadata: { name: "Asha Kumari" } }), "Asha Kumari");
  assert.equal(getAccountName({}), "");
});

test("greeting names use the display name or first Google name", () => {
  assert.equal(
    getGreetingName({ displayName: "Asha K", userMetadata: { given_name: "Asha Kumari" } }),
    "Asha K",
  );
  assert.equal(getGreetingName({ userMetadata: { given_name: "Asha", full_name: "Asha Kumari" } }), "Asha");
  assert.equal(getGreetingName({ userMetadata: { full_name: "Asha Kumari" } }), "Asha");
  assert.equal(getGreetingName({ userMetadata: { name: "  Asha   Kumari  " } }), "Asha");
  assert.equal(getGreetingName({}), "");
});

test("name normalization and initials handle whitespace, limits and unicode", () => {
  assert.equal(normalizeDisplayName("  Asha \n  Kumari "), "Asha Kumari");
  assert.equal(normalizeDisplayName(null), "");
  assert.equal(normalizeDisplayName("a".repeat(100)).length, 80);
  assert.equal(getNameInitial("Asha Kumari"), "A");
  assert.equal(getNameInitial("  asha"), "A");
  assert.equal(getNameInitial(""), "");
  assert.equal(getNameInitial("\u00c9mile"), "\u00c9");
});

test("account dates use the profile timezone", () => {
  assert.equal(
    formatAccountDate("2027-01-28T20:00:00.000Z", { timezone: "Asia/Kolkata", locale: "en-IN" }),
    "29 Jan 2027",
  );
  assert.equal(formatAccountDate(null), "");
});

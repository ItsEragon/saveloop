import test from "node:test";
import assert from "node:assert/strict";
import {
  CHALLENGE_TEMPLATES,
  DEFAULT_TEMPLATE_KEY,
  getChallengeTemplate,
  isChallengeTemplateKey,
  nextChallengeTemplate,
} from "../src/config/challenges.js";
import { endDateForSlots } from "../src/lib/savings/dates.js";

test("challenge templates expose the fixed 30/60/90/365 ladder", () => {
  assert.deepEqual(CHALLENGE_TEMPLATES.map((item) => item.slots), [30, 60, 90, 365]);
  assert.equal(DEFAULT_TEMPLATE_KEY, "standard");
  assert.equal(getChallengeTemplate("starter_30").defaultName, "30-Day Savings");
  assert.equal(getChallengeTemplate("standard").defaultName, "365-Day Savings");
  assert.equal(isChallengeTemplateKey("stretch_90"), true);
  assert.equal(isChallengeTemplateKey("custom"), false);
  assert.equal(nextChallengeTemplate("starter_30").key, "builder_60");
  assert.equal(nextChallengeTemplate("builder_60").key, "stretch_90");
  assert.equal(nextChallengeTemplate("stretch_90").key, "standard");
  assert.equal(nextChallengeTemplate("standard"), null);
});

test("template end dates count the start day as day one", () => {
  assert.equal(endDateForSlots("2026-01-01", 30), "2026-01-30");
  assert.equal(endDateForSlots("2026-01-01", 60), "2026-03-01");
  assert.equal(endDateForSlots("2026-01-01", 90), "2026-03-31");
  assert.equal(endDateForSlots("2026-01-01", 365), "2026-12-31");
  assert.equal(endDateForSlots("2026-01-01", 0), null);
});

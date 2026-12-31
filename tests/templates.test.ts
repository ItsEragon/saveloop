import test from "node:test";
import assert from "node:assert/strict";
import {
  CHALLENGE_TEMPLATES,
  DEFAULT_TEMPLATE_KEY,
  HOME_EXTEND_MIN_PROGRESS_PERCENT,
  getChallengeTemplate,
  isChallengeTemplateKey,
  nextChallengeTemplate,
  shouldShowHomeExtend,
} from "../src/config/challenges.js";
import { endDateForSlots } from "../src/lib/savings/dates.js";

test("challenge templates expose the fixed 30/60/90/365 ladder", () => {
  assert.deepEqual(CHALLENGE_TEMPLATES.map((item) => item.slots), [30, 60, 90, 365]);
  assert.equal(DEFAULT_TEMPLATE_KEY, "standard");
  assert.equal(getChallengeTemplate("starter_30")!.defaultName, "30-Day Savings");
  assert.equal(getChallengeTemplate("standard")!.defaultName, "365-Day Savings");
  assert.deepEqual(CHALLENGE_TEMPLATES.map((item) => item.nickname), ["Starter", "Builder", "Climber", "Marathon"]);
  assert.equal(isChallengeTemplateKey("stretch_90"), true);
  assert.equal(isChallengeTemplateKey("custom"), false);
  assert.equal(nextChallengeTemplate("starter_30")!.key, "builder_60");
  assert.equal(nextChallengeTemplate("builder_60")!.key, "stretch_90");
  assert.equal(nextChallengeTemplate("stretch_90")!.key, "standard");
  assert.equal(nextChallengeTemplate("standard"), null);
});

test("template end dates count the start day as day one", () => {
  assert.equal(endDateForSlots("2026-01-01", 30), "2026-01-30");
  assert.equal(endDateForSlots("2026-01-01", 60), "2026-03-01");
  assert.equal(endDateForSlots("2026-01-01", 90), "2026-03-31");
  assert.equal(endDateForSlots("2026-01-01", 365), "2026-12-31");
  assert.equal(endDateForSlots("2026-01-01", 0), null);
});

test("dashboard Extend stays hidden below 80 percent or after the last day", () => {
  const challenge = {
    template_key: "starter_30",
    end_date: "2026-12-31",
    archived_at: null,
  };
  const base = { challenge, today: "2026-12-29" };
  assert.equal(HOME_EXTEND_MIN_PROGRESS_PERCENT, 80);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 0 }), false);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 79.9 }), false);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 80 }), true);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 100 }), true);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 80, today: "2027-01-01" }), false);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 90, challenge: { ...challenge, template_key: "standard" } }), false);
  assert.equal(shouldShowHomeExtend({ ...base, progressPercent: 90, challenge: { ...challenge, archived_at: "2026-12-29T00:00:00Z" } }), false);
});

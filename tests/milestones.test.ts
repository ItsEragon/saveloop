import test from "node:test";
import assert from "node:assert/strict";
import {
  MILESTONE_VERSION,
  findNewMilestones,
  nextMilestone,
  summarizeMilestones,
} from "../src/lib/savings/milestones.js";
import { addDaysToDateString } from "../src/lib/savings/dates.js";

const standardChallenge = {
  start_date: "2027-01-01",
  end_date: "2027-12-31",
  minimum_amount_minor: 100,
  increment_minor: 100,
  slot_count: 365,
};

function entry(savedOn, slotNumber, amountMinor, createdAt = `${savedOn}T10:00:00Z`) {
  return {
    saved_on: savedOn,
    slot_number: slotNumber,
    amount_minor: amountMinor,
    created_at: createdAt,
  };
}

function milestone(result, id) {
  return result.find((item) => item.id === id);
}

test("milestones start locked in a stable versioned order", () => {
  const result = summarizeMilestones({
    challenge: standardChallenge,
    entries: [],
  });
  assert.equal(result.length, 8);
  assert.ok(result.every((item) => item.version === MILESTONE_VERSION));
  assert.ok(result.every((item) => item.achieved === false && item.earnedOn === null));
  assert.deepEqual(result.map((item) => item.id), [
    "first_entry",
    "ten_entries",
    "seven_day_streak",
    "top_slots",
    "target_25",
    "target_50",
    "target_75",
    "target_100",
  ]);
});

test("first-entry and ten-entry milestones use chronological entry dates", () => {
  const entries = Array.from({ length: 10 }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return entry(`2027-01-${day}`, index + 1, 100 * (index + 1));
  }).reverse();

  const result = summarizeMilestones({ challenge: standardChallenge, entries });
  assert.equal(milestone(result, "first_entry").earnedOn, "2027-01-01");
  assert.equal(milestone(result, "ten_entries").earnedOn, "2027-01-10");

  const nine = summarizeMilestones({ challenge: standardChallenge, entries: entries.slice(1) });
  assert.equal(milestone(nine, "first_entry").achieved, true);
  assert.equal(milestone(nine, "ten_entries").achieved, false);
});

test("seven-day streak ignores duplicate deposits and breaks on a missed day", () => {
  const entries = [
    entry("2027-01-01", 1, 100),
    entry("2027-01-01", 2, 200),
    entry("2027-01-02", 3, 300),
    entry("2027-01-03", 4, 400),
    entry("2027-01-04", 5, 500),
    entry("2027-01-05", 6, 600),
    entry("2027-01-06", 7, 700),
  ];
  const sixDays = summarizeMilestones({ challenge: standardChallenge, entries });
  assert.equal(milestone(sixDays, "seven_day_streak").achieved, false);

  entries.push(entry("2027-01-07", 8, 800));
  const sevenDays = summarizeMilestones({ challenge: standardChallenge, entries });
  assert.equal(milestone(sevenDays, "seven_day_streak").earnedOn, "2027-01-07");

  const broken = sevenDays.length
    ? summarizeMilestones({
      challenge: standardChallenge,
      entries: entries.filter((item) => item.saved_on !== "2027-01-04"),
    })
    : null;
  assert.equal(milestone(broken, "seven_day_streak").achieved, false);
});

test("top-slots milestone requires every slot from 301 to 365", () => {
  const allTopSlots = Array.from({ length: 65 }, (_, index) =>
    entry(`2027-02-${String((index % 28) + 1).padStart(2, "0")}`, index + 301, 100 * (index + 301)));
  const complete = summarizeMilestones({
    challenge: standardChallenge,
    entries: allTopSlots,
  });
  assert.equal(milestone(complete, "top_slots").achieved, true);
  assert.equal(milestone(complete, "top_slots").earnedOn, "2027-02-28");

  const missingOne = summarizeMilestones({
    challenge: standardChallenge,
    entries: allTopSlots.filter((item) => item.slot_number !== 333),
  });
  assert.equal(milestone(missingOne, "top_slots").achieved, false);

  const tooSmall = summarizeMilestones({
    challenge: { ...standardChallenge, slot_count: 300 },
    entries: allTopSlots,
  });
  assert.equal(milestone(tooSmall, "top_slots"), undefined);
  assert.equal(tooSmall.length, 7);
});

test("target milestones use exact integer threshold arithmetic", () => {
  const smallChallenge = {
    start_date: "2027-01-01",
    end_date: "2027-01-04",
    minimum_amount_minor: 100,
    increment_minor: 100,
    slot_count: 4,
  };
  const entries = [
    entry("2027-01-01", 1, 100),
    entry("2027-01-02", 2, 200),
    entry("2027-01-03", 3, 300),
    entry("2027-01-04", 4, 400),
  ];
  const result = summarizeMilestones({ challenge: smallChallenge, entries });
  assert.equal(milestone(result, "target_25").earnedOn, "2027-01-02");
  assert.equal(milestone(result, "target_50").earnedOn, "2027-01-03");
  assert.equal(milestone(result, "target_75").earnedOn, "2027-01-04");
  assert.equal(milestone(result, "target_100").earnedOn, "2027-01-04");
});

test("undo can revoke milestones and recalculation ignores out-of-challenge entries", () => {
  const entries = [
    entry("2026-12-31", 1, 36500),
    entry("2027-01-01", 2, 100),
    entry("2027-01-02", 3, 200),
    entry("2027-01-03", 4, 300),
  ];
  const before = summarizeMilestones({ challenge: standardChallenge, entries });
  assert.equal(milestone(before, "first_entry").earnedOn, "2027-01-01");
  assert.equal(milestone(before, "target_25").achieved, false);

  const after = summarizeMilestones({
    challenge: standardChallenge,
    entries: entries.filter((item) => item.slot_number !== 4),
  });
  assert.equal(milestone(after, "first_entry").earnedOn, "2027-01-01");
  assert.equal(milestone(after, "target_25").achieved, false);

  const noEntries = summarizeMilestones({
    challenge: standardChallenge,
    entries: [entry("2026-12-31", 1, 100)],
  });
  assert.equal(milestone(noEntries, "first_entry").achieved, false);
});

test("next milestone and unacknowledged milestone helpers", () => {
  const empty = summarizeMilestones({ challenge: standardChallenge, entries: [] });
  assert.equal(nextMilestone(empty)!.id, "first_entry");
  assert.deepEqual(findNewMilestones(empty), []);

  const one = summarizeMilestones({
    challenge: standardChallenge,
    entries: [entry("2027-01-01", 1, 100)],
  });
  assert.equal(nextMilestone(one)!.id, "ten_entries");
  assert.deepEqual(findNewMilestones(one).map((item) => item.id), ["first_entry"]);
  assert.deepEqual(findNewMilestones(one, new Set(["first_entry"])), []);

  const allDone = summarizeMilestones({
    challenge: standardChallenge,
    entries: Array.from({ length: 365 }, (_, index) =>
      entry(addDaysToDateString("2027-01-01", index), index + 1, (index + 1) * 100)),
  });
  assert.equal(nextMilestone(allDone), null);
  assert.equal(findNewMilestones(allDone, new Set(allDone.map((item) => item.id))).length, 0);
});

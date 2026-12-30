import { totalTargetMinor } from "./calculations";
import { addDaysToDateString, isValidDateString } from "./dates";
import type { Milestone } from "@/lib/types";

interface MilestoneChallenge {
  start_date: string;
  end_date: string;
  minimum_amount_minor: number;
  increment_minor: number;
  slot_count: number;
}
interface MilestoneEntry {
  saved_on: string;
  amount_minor: number;
  created_at?: string | null;
  slot_number: number;
}

export const MILESTONE_VERSION = 1;

const DEFINITIONS = [
  {
    id: "first_entry",
    title: "First saving",
    description: "Record your first slot.",
  },
  {
    id: "ten_entries",
    title: "10 savings",
    description: "Record 10 entries.",
  },
  {
    id: "seven_day_streak",
    title: "7-day streak",
    description: "Save on 7 days in a row.",
  },
  {
    id: "top_slots",
    title: "Top 65 slots",
    description: "Complete slots 301–365.",
  },
  {
    id: "target_25",
    title: "Quarter target",
    description: "25% of your goal.",
  },
  {
    id: "target_50",
    title: "Halfway",
    description: "50% of your goal.",
  },
  {
    id: "target_75",
    title: "Three quarters",
    description: "75% of your goal.",
  },
  {
    id: "target_100",
    title: "Goal reached",
    description: "100% of your goal.",
  },
];

function sortedEligibleEntries(entries: readonly MilestoneEntry[], challenge: MilestoneChallenge): MilestoneEntry[] {
  return entries
    .filter((entry) =>
      isValidDateString(entry.saved_on)
      && entry.saved_on >= challenge.start_date
      && entry.saved_on <= challenge.end_date)
    .slice()
    .sort((a, b) =>
      a.saved_on.localeCompare(b.saved_on)
      || String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
      || a.slot_number - b.slot_number);
}

function earnedDateForTarget(sortedEntries: readonly MilestoneEntry[], targetMinor: number, percent: number): string | null {
  if (targetMinor <= 0) return null;
  let total = 0;
  for (const entry of sortedEntries) {
    total += Number(entry.amount_minor) || 0;
    if (total * 100 >= targetMinor * percent) return entry.saved_on;
  }
  return null;
}

export function summarizeMilestones({ challenge, entries }: { challenge: MilestoneChallenge; entries: readonly MilestoneEntry[] }): Milestone[] {
  const sorted = sortedEligibleEntries(entries, challenge);
  const uniqueDates = [...new Set(sorted.map((entry) => entry.saved_on))].sort();
  const totalTarget = totalTargetMinor(
    challenge.minimum_amount_minor,
    challenge.increment_minor,
    challenge.slot_count,
  );

  let sevenDayDate: string | null = null;
  let run = 0;
  for (let index = 0; index < uniqueDates.length; index += 1) {
    if (index > 0 && addDaysToDateString(uniqueDates[index - 1], 1) === uniqueDates[index]) {
      run += 1;
    } else {
      run = 1;
    }
    if (run >= 7) {
      sevenDayDate = uniqueDates[index];
      break;
    }
  }

  let topSlotsDate: string | null = null;
  if (challenge.slot_count >= 365) {
    const savedBySlot = new Map<number, string>();
    for (const entry of sorted) {
      if (entry.slot_number >= 301 && entry.slot_number <= 365) {
        savedBySlot.set(entry.slot_number, entry.saved_on);
      }
    }
    if (savedBySlot.size === 65) {
      topSlotsDate = [...savedBySlot.values()].sort().at(-1) ?? null;
    }
  }

  const earnedById: Record<string, string | null> = {
    first_entry: sorted[0]?.saved_on ?? null,
    ten_entries: sorted[9]?.saved_on ?? null,
    seven_day_streak: sevenDayDate,
    top_slots: topSlotsDate,
    target_25: earnedDateForTarget(sorted, totalTarget, 25),
    target_50: earnedDateForTarget(sorted, totalTarget, 50),
    target_75: earnedDateForTarget(sorted, totalTarget, 75),
    target_100: earnedDateForTarget(sorted, totalTarget, 100),
  };

  return DEFINITIONS
    .filter((definition) => definition.id !== "top_slots" || challenge.slot_count >= 365)
    .map((definition) => {
      const earnedOn = earnedById[definition.id] ?? null;
      return {
        ...definition,
        version: MILESTONE_VERSION,
        achieved: Boolean(earnedOn),
        earnedOn,
      };
    });
}

export function nextMilestone(milestones: readonly Milestone[]): Milestone | null {
  return milestones.find((item) => !item.achieved) ?? null;
}

export function findNewMilestones(milestones: readonly Milestone[], acknowledgedKeys: ReadonlySet<string> = new Set()): Milestone[] {
  return milestones.filter((item) => item.achieved && !acknowledgedKeys.has(item.id));
}

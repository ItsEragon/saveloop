export function slotAmountMinor(minimumAmountMinor, incrementMinor, slotNumber) {
  return minimumAmountMinor + (slotNumber - 1) * incrementMinor;
}

export function totalTargetMinor(minimumAmountMinor, incrementMinor, slotCount) {
  return (slotCount * (2 * minimumAmountMinor + (slotCount - 1) * incrementMinor)) / 2;
}

export function summarizeChallenge(challenge, entries) {
  const targetMinor = totalTargetMinor(
    challenge.minimum_amount_minor,
    challenge.increment_minor,
    challenge.slot_count,
  );
  const totalSavedMinor = entries.reduce((sum, entry) => sum + entry.amount_minor, 0);
  const completedSlots = entries.length;
  const remainingSlots = Math.max(0, challenge.slot_count - completedSlots);
  const rawPercent = targetMinor > 0 ? (totalSavedMinor / targetMinor) * 100 : 0;
  return {
    targetMinor,
    totalSavedMinor,
    completedSlots,
    remainingSlots,
    remainingMinor: Math.max(0, targetMinor - totalSavedMinor),
    percent: Math.min(100, Math.max(0, rawPercent)),
  };
}

export function formatPercent(percent) {
  if (!Number.isFinite(percent) || percent <= 0) return "0%";
  if (percent < 0.1) return "<0.1%";
  const rounded = Math.round(percent * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

export function challengeStatusCode(challenge, today, completedSlots) {
  if (challenge.archived_at) return "archived";
  if (completedSlots >= challenge.slot_count) return "completed";
  if (today < challenge.start_date) return "upcoming";
  if (today > challenge.end_date) return "past-due";
  return "active";
}

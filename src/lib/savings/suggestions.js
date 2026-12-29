import { slotAmountMinor } from "./calculations.js";

export function parseBudgetToMinor(value, exponent) {
  const text = String(value ?? "").trim();
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  const digits = Number.isInteger(exponent) && exponent > 0 ? Math.min(exponent, 4) : 0;
  const [wholePart, fraction = ""] = text.split(".");
  if (fraction.length > digits) return null;
  const whole = Number(wholePart);
  if (!Number.isSafeInteger(whole)) return null;
  const factor = 10 ** digits;
  const fractionMinor = digits === 0
    ? 0
    : Number((fraction + "0".repeat(digits)).slice(0, digits));
  const minor = whole * factor + fractionMinor;
  return Number.isSafeInteger(minor) ? minor : null;
}

export function suggestPendingSlots({ challenge, entries, budgetMinor }) {
  const usedSlots = new Set(entries.map((entry) => Number(entry.slot_number)));
  const pending = [];

  for (let slot = 1; slot <= challenge.slot_count; slot += 1) {
    if (usedSlots.has(slot)) continue;
    pending.push({
      slotNumber: slot,
      amountMinor: slotAmountMinor(
        challenge.minimum_amount_minor,
        challenge.increment_minor,
        slot,
      ),
    });
  }

  const pendingCount = pending.length;
  const smallestPendingMinor = pendingCount
    ? Math.min(...pending.map((item) => item.amountMinor))
    : null;

  if (!Number.isSafeInteger(budgetMinor) || budgetMinor <= 0 || pendingCount === 0) {
    return {
      budgetMinor: Number.isSafeInteger(budgetMinor) && budgetMinor > 0 ? budgetMinor : 0,
      suggestions: [],
      totalMinor: 0,
      remainingBudgetMinor: Number.isSafeInteger(budgetMinor) && budgetMinor > 0 ? budgetMinor : 0,
      pendingCount,
      smallestPendingMinor,
    };
  }

  const seenAmounts = new Set();
  const candidates = pending
    .filter((item) => {
      if (seenAmounts.has(item.amountMinor)) return false;
      seenAmounts.add(item.amountMinor);
      return true;
    })
    .sort((a, b) => b.amountMinor - a.amountMinor || b.slotNumber - a.slotNumber);

  let remaining = budgetMinor;
  const suggestions = [];
  for (const item of candidates) {
    if (item.amountMinor > remaining) continue;
    suggestions.push(item);
    remaining -= item.amountMinor;
    if (remaining === 0) break;
  }

  return {
    budgetMinor,
    suggestions,
    totalMinor: budgetMinor - remaining,
    remainingBudgetMinor: remaining,
    pendingCount,
    smallestPendingMinor,
  };
}

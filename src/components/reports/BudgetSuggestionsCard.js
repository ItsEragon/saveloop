"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/savings/currency";
import { parseBudgetToMinor, suggestPendingSlots } from "@/lib/savings/suggestions";
import {
  describedBy,
  fieldBaseClass,
  fieldErrorClass,
} from "@/components/ui/fields";
import GlassSurface from "@/components/ui/GlassSurface";

const INPUT_ID = "suggestion-budget";
const HINT = "Suggestions are not saved automatically.";

export default function BudgetSuggestionsCard({ challenge, entries }) {
  const [budgetText, setBudgetText] = useState("");
  const trimmed = budgetText.trim();
  let budgetMinor = null;
  let error = "";

  if (trimmed) {
    const parsed = parseBudgetToMinor(trimmed, challenge.currency_exponent);
    if (parsed === null) {
      error = "Enter a valid amount, like 500 or 125.50.";
    } else if (parsed <= 0) {
      error = "Enter an amount greater than zero.";
    } else {
      budgetMinor = parsed;
    }
  }

  const result = budgetMinor !== null
    ? suggestPendingSlots({ challenge, entries, budgetMinor })
    : null;
  const visibleSuggestions = result ? result.suggestions.slice(0, 12) : [];
  const extraCount = result ? result.suggestions.length - visibleSuggestions.length : 0;
  const extraMinor = result
    ? result.suggestions
      .slice(visibleSuggestions.length)
      .reduce((sum, item) => sum + item.amountMinor, 0)
    : 0;

  let status = "";
  if (!trimmed) {
    status = "Enter a budget to see pending slots that fit.";
  } else if (!error && result) {
    if (result.pendingCount === 0) {
      status = "Every slot is already saved.";
    } else if (result.suggestions.length === 0) {
      status = `No pending slot fits this budget. The smallest pending slot is ${formatMoney(result.smallestPendingMinor, challenge.currency)}.`;
    } else if (result.remainingBudgetMinor > 0) {
      status = `${formatMoney(result.totalMinor, challenge.currency)} of your ${formatMoney(result.budgetMinor, challenge.currency)} budget suggested, with ${formatMoney(result.remainingBudgetMinor, challenge.currency)} unassigned.`;
    } else {
      status = `${formatMoney(result.totalMinor, challenge.currency)} of your ${formatMoney(result.budgetMinor, challenge.currency)} budget suggested.`;
    }
  }

  return (
    <GlassSurface
      role="region"
      aria-labelledby="planner-heading"
      className="mt-5"
      contentClassName="p-5 sm:p-6"
    >
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-jade dark:text-mint">Planner</p>
          <h2 id="planner-heading" className="mt-1 text-2xl font-bold tracking-tight">
            Next saving
          </h2>
          <p className="mt-1 text-sm leading-relaxed opacity-70">
            See pending slots that fit a budget. Suggestions are not saved automatically.
          </p>

          <label htmlFor={INPUT_ID} className="mt-5 block text-sm font-semibold">
            Available budget ({challenge.currency})
          </label>
          <input
            id={INPUT_ID}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 500"
            maxLength={14}
            value={budgetText}
            onChange={(event) => setBudgetText(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy(INPUT_ID, error, HINT)}
            className={`${fieldBaseClass} mt-1.5 ${error ? fieldErrorClass : ""}`}
          />
          {error ? (
            <p id={`${INPUT_ID}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          ) : (
            <p id={`${INPUT_ID}-hint`} className="mt-1.5 text-sm opacity-70">{HINT}</p>
          )}
        </div>

        <div className="min-w-0">
          <div className="min-h-36 rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055]">
            <p className="text-sm font-semibold">Suggested slots</p>
            <p role="status" aria-live="polite" className="mt-1 text-sm leading-relaxed opacity-70">
              {status}
            </p>
            {visibleSuggestions.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {visibleSuggestions.map((item) => (
                  <li
                    key={item.slotNumber}
                    className="flex min-h-11 items-center gap-2 rounded-inset border border-deep-teal/15 bg-white/80 px-3 tabular-nums dark:border-white/15 dark:bg-white/10"
                  >
                    <span className="text-[11px] font-semibold opacity-65">Slot {item.slotNumber}</span>
                    <span className="text-sm font-semibold">{formatMoney(item.amountMinor, challenge.currency)}</span>
                  </li>
                ))}
                {extraCount > 0 ? (
                  <li className="flex min-h-11 items-center rounded-inset border border-deep-teal/10 px-3 text-xs font-medium tabular-nums opacity-65 dark:border-white/10">
                    +{extraCount} more {extraCount === 1 ? "slot" : "slots"} · {formatMoney(extraMinor, challenge.currency)}
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </GlassSurface>
  );
}

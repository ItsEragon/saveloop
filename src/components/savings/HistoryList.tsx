"use client";

import { useCallback, useState } from "react";
import type { Challenge, SavingsEntry } from "@/lib/types";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import GlassSurface from "@/components/ui/GlassSurface";
import UndoDialog from "./UndoDialog";

export default function HistoryList({ challenge, entries }: { challenge: Challenge; entries: SavingsEntry[] }) {
  const [selected, setSelected] = useState<{ entry: SavingsEntry; expectedRevision: number } | null>(null);
  const [notice, setNotice] = useState("");
  const handleNotice = useCallback((message) => setNotice(message), []);
  const locale = localeForCurrency(challenge.currency);

  function openUndo(entry: SavingsEntry) {
    setNotice("");
    setSelected({ entry, expectedRevision: challenge.revision });
  }

  return (
    <>
      <div role="status" aria-live="polite" className="mt-2 min-h-6 text-sm font-semibold text-jade dark:text-mint">
        {notice ? <span key={notice} className="notice-in">{notice}</span> : null}
      </div>
      <GlassSurface contentClassName="px-4 sm:px-6">
        <ul className="divide-y divide-deep-teal/10 dark:divide-white/10">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-lg font-bold tracking-tight tabular-nums">{formatMoney(entry.amount_minor, challenge.currency)}</p>
                <p className="mt-0.5 text-sm opacity-70">
                  Slot {entry.slot_number} · Saved {formatSavedDate(entry.saved_on, locale)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openUndo(entry)}
                aria-label={`Undo saved slot ${entry.slot_number}, ${formatMoney(entry.amount_minor, challenge.currency)}`}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-pill border border-deep-teal/15 bg-white/80 px-4 text-sm font-semibold text-deep-teal shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition duration-150 ease-[var(--ease-ios)] hover:border-jade hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-mint dark:hover:text-mint dark:focus-visible:outline-mint"
              >
                Undo
              </button>
            </li>
          ))}
        </ul>
      </GlassSurface>
      {selected ? (
        <UndoDialog
          key={`undo-${selected.entry.id}`}
          challengeId={challenge.id}
          currency={challenge.currency}
          slotNumber={selected.entry.slot_number}
          amountMinor={selected.entry.amount_minor}
          entryId={selected.entry.id}
          expectedRevision={selected.expectedRevision}
          onClose={() => setSelected(null)}
          onNotice={handleNotice}
        />
      ) : null}
    </>
  );
}

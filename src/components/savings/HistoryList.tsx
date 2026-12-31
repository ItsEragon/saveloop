"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Challenge, SavingsEntry } from "@/lib/types";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import Button from "@/components/ui/Button";
import GlassSurface from "@/components/ui/GlassSurface";
import UndoDialog from "./UndoDialog";

export default function HistoryList({ challenge, entries }: { challenge: Challenge; entries: SavingsEntry[] }) {
  const pathname = usePathname();
  const [selected, setSelected] = useState<{ entry: SavingsEntry; expectedRevision: number } | null>(null);
  const [notice, setNotice] = useState("");
  const handleNotice = useCallback((message) => setNotice(message), []);
  const locale = localeForCurrency(challenge.currency);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setNotice("");
      setSelected(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function openUndo(entry: SavingsEntry) {
    setNotice("");
    setSelected({ entry, expectedRevision: challenge.revision });
  }

  return (
    <>
      <div role="status" aria-live="polite" className="mt-2 min-h-6 text-sm font-medium text-jade dark:text-mint">
        {notice ? <span key={notice} className="notice-in">{notice}</span> : null}
      </div>
      <GlassSurface contentClassName="px-4 sm:px-6">
        <ul className="divide-y divide-deep-teal/10 dark:divide-white/10">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-lg font-medium tracking-tight tabular-nums">{formatMoney(entry.amount_minor, challenge.currency)}</p>
                <p className="mt-0.5 text-sm opacity-70">
                  Slot {entry.slot_number} · Saved {formatSavedDate(entry.saved_on, locale)}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => openUndo(entry)}
                aria-label={`Undo saved slot ${entry.slot_number}, ${formatMoney(entry.amount_minor, challenge.currency)}`}
              >
                Undo
              </Button>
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

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { Challenge, SavingsEntry } from "@/lib/types";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import AppCard from "@/components/ui/AppCard";

const UndoDialog = dynamic(() => import("./UndoDialog"), { ssr: false });

const PAGE_SIZE = 25;

export default function HistoryList({ challenge, entries }: { challenge: Challenge; entries: SavingsEntry[] }) {
  const pathname = usePathname();
  const [selected, setSelected] = useState<{ entry: SavingsEntry; expectedRevision: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [visibleCount, setVisibleCount] = useState(() => Math.min(entries.length, PAGE_SIZE));
  const sentinelRef = useRef<HTMLLIElement | null>(null);
  const handleNotice = useCallback((message) => setNotice(message), []);
  const locale = localeForCurrency(challenge.currency);
  const visibleEntries = entries.slice(0, visibleCount);
  const remaining = entries.length - visibleEntries.length;
  const loadMore = useCallback(() => {
    setVisibleCount((count) => Math.min(entries.length, count + PAGE_SIZE));
  }, [entries.length]);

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

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || remaining <= 0 || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (observed) => {
        if (observed.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, remaining, visibleCount]);

  function openUndo(entry: SavingsEntry) {
    setNotice("");
    setSelected({ entry, expectedRevision: challenge.revision });
  }

  return (
    <>
      <div role="status" aria-live="polite" className="mt-2 min-h-6 text-sm font-medium text-jade dark:text-mint">
        {notice ? <span key={notice} className="notice-in">{notice}</span> : null}
      </div>
      <AppCard contentClassName="px-4 sm:px-6">
        <ul className="divide-y divide-deep-teal/10 dark:divide-white/10">
          {visibleEntries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-lg font-medium tracking-tight tabular-nums">{formatMoney(entry.amount_minor, challenge.currency)}</p>
                <p className="mt-0.5 text-sm opacity-70">
                  Slot {entry.slot_number} · Saved {formatSavedDate(entry.saved_on, locale)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openUndo(entry)}
                aria-label={`Undo saved slot ${entry.slot_number}, ${formatMoney(entry.amount_minor, challenge.currency)}`}
                className="slot-tile slot-tile-pending touch-target inline-flex min-h-12 max-w-full shrink-0 cursor-pointer items-center justify-center rounded-pill px-4 py-2 text-center text-sm leading-tight font-semibold transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] dark:focus-visible:outline-mint"
              >
                Undo
              </button>
            </li>
          ))}
          {remaining > 0 ? (
            <li ref={sentinelRef} className="py-4 text-center">
              <button
                type="button"
                onClick={loadMore}
                className="slot-tile slot-tile-pending touch-target inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center rounded-pill px-4 py-2 text-center text-sm leading-tight font-semibold transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] dark:focus-visible:outline-mint"
              >
                Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} remaining)
              </button>
            </li>
          ) : null}
        </ul>
      </AppCard>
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

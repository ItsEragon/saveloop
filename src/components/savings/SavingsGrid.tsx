"use client";

import AppViewTransition from "@/components/ui/AppViewTransition";
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState, addTransitionType } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { Challenge, SavingsEntry } from "@/lib/types";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import { slotAmountMinor, summarizeChallenge } from "@/lib/savings/calculations";
import GlassTabs from "@/components/ui/GlassTabs";

// Dialog chunks load on first open instead of shipping with the dashboard.
const RecordDialog = dynamic(() => import("./RecordDialog"), { ssr: false });
const UndoDialog = dynamic(() => import("./UndoDialog"), { ssr: false });

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 6.2 4.7 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type GridFilter = "pending" | "saved" | "all";
const SLOT_PAGE_SIZE = 60;

type SelectedSlot =
  | { type: "record"; slotNumber: number; amountMinor: number; expectedRevision: number }
  | { type: "undo"; entry: SavingsEntry; slotNumber: number; amountMinor: number; expectedRevision: number };

interface SlotCellProps {
  slotNumber: number;
  entry: SavingsEntry | undefined;
  amountMinor: number;
  disabled: boolean;
  label: string;
  currency: Challenge["currency"];
  celebrating: boolean;
  onSelect: (entry: SavingsEntry | undefined, slotNumber: number, amountMinor: number) => void;
}

const SlotCell = memo(function SlotCell({
  slotNumber,
  entry,
  amountMinor,
  disabled,
  label,
  currency,
  celebrating,
  onSelect,
}: SlotCellProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={() => onSelect(entry, slotNumber, amountMinor)}
      className={`slot-tile ${entry ? "slot-tile-saved" : "slot-tile-pending"} flex min-h-16 w-full cursor-pointer flex-col items-center justify-center rounded-inset px-1 py-2 text-center transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.96] disabled:cursor-not-allowed dark:focus-visible:outline-mint ${celebrating ? "saved-slot-pop" : ""}`}
    >
      <span className="flex items-center gap-1 text-xs font-medium leading-none tabular-nums opacity-85">
        {entry ? <CheckIcon /> : null}
        <span>{slotNumber}</span>
      </span>
      <span className="mt-1 text-xs font-medium leading-tight tabular-nums sm:text-xs">
        {formatMoney(amountMinor, currency)}
      </span>
    </button>
  );
});

export default function SavingsGrid({ challenge, entries, canSave }: { challenge: Challenge; entries: SavingsEntry[]; canSave: boolean }) {
  const [filter, setFilter] = useState<GridFilter>("pending");
  const [selected, setSelected] = useState<SelectedSlot | null>(null);
  const pathname = usePathname();
  const [notice, setNotice] = useState("");
  const [celebratingSlot, setCelebratingSlot] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(SLOT_PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const previousSlotsRef = useRef<Set<number> | null>(null);
  const handleNotice = useCallback((message: string) => setNotice(message), []);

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

  const entryBySlot = useMemo(
    () => new Map(entries.map((entry) => [entry.slot_number, entry])),
    [entries],
  );
  const summary = useMemo(() => summarizeChallenge(challenge, entries), [challenge, entries]);
  const slots = useMemo(
    () => Array.from({ length: challenge.slot_count }, (_, index) => index + 1),
    [challenge.slot_count],
  );
  const locale = localeForCurrency(challenge.currency);

  useEffect(() => {
    const current = new Set(entries.map((entry) => entry.slot_number));
    const previous = previousSlotsRef.current;
    previousSlotsRef.current = current;
    if (!previous) return;
    const added = [...current].filter((slotNumber) => !previous.has(slotNumber));
    if (added.length !== 1) return;
    const frame = requestAnimationFrame(() => setCelebratingSlot(added[0]));
    const timer = setTimeout(() => setCelebratingSlot(null), 700);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [entries]);

  const visibleSlots = useMemo(() => slots.filter((slotNumber) => {
    if (filter === "pending") return !entryBySlot.has(slotNumber);
    if (filter === "saved") return entryBySlot.has(slotNumber);
    return true;
  }), [entryBySlot, filter, slots]);

  const filters = useMemo(() => [
    { value: "pending", label: "Pending", count: summary.remainingSlots },
    { value: "saved", label: "Saved", count: summary.completedSlots },
    { value: "all", label: "All", count: challenge.slot_count },
  ], [challenge.slot_count, summary.completedSlots, summary.remainingSlots]);

  const renderedSlots = useMemo(
    () => visibleSlots.slice(0, visibleCount),
    [visibleCount, visibleSlots],
  );
  const remainingSlots = visibleSlots.length - renderedSlots.length;

  const loadMore = useCallback(() => {
    setVisibleCount((count) => Math.min(visibleSlots.length, count + SLOT_PAGE_SIZE));
  }, [visibleSlots.length]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || remainingSlots <= 0 || typeof IntersectionObserver === "undefined") {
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
  }, [loadMore, remainingSlots, visibleCount]);

  const openSlot = useCallback((entry: SavingsEntry | undefined, slotNumber: number, amountMinor: number) => {
    setNotice("");
    if (entry) {
      setSelected({ type: "undo", entry, slotNumber, amountMinor, expectedRevision: challenge.revision });
    } else {
      setSelected({ type: "record", slotNumber, amountMinor, expectedRevision: challenge.revision });
    }
  }, [challenge.revision]);

  const handleFilterChange = useCallback((value: string) => {
    const next = value as GridFilter;
    const nextCount = next === "pending"
      ? summary.remainingSlots
      : next === "saved"
        ? summary.completedSlots
        : challenge.slot_count;
    startTransition(() => {
      addTransitionType("filter-change");
      setVisibleCount(Math.min(SLOT_PAGE_SIZE, nextCount));
      setFilter(next);
    });
  }, [challenge.slot_count, summary.completedSlots, summary.remainingSlots]);

  return (
    <section aria-labelledby="slots-heading" className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="slots-heading" className="text-xl font-medium tracking-tight">Choose an amount</h2>
          <p className="mt-1 text-sm opacity-70">Select an unused slot when you have set the amount aside.</p>
        </div>
        <GlassTabs
          value={filter}
          onValueChange={handleFilterChange}
          items={filters}
          label="Filter slots"
        />
      </div>

      <div role="status" aria-live="polite" className="mt-3 min-h-6 text-sm font-medium text-jade dark:text-mint">
        {notice ? <span key={notice} className="notice-in">{notice}</span> : null}
      </div>

      <AppViewTransition
        key={filter}
        enter={{ "filter-change": "vt-in", default: "none" }}
        exit={{ "filter-change": "vt-out", default: "none" }}
        default="none"
      >
        <div className="mt-4">
          {visibleSlots.length === 0 ? (
            <p className="rounded-inset bg-deep-teal/[0.045] p-6 text-center text-sm opacity-70 dark:bg-white/[0.055]">
              {filter === "saved" ? "No slots are saved yet." : "All slots are saved."}
            </p>
          ) : null}

          <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
        {renderedSlots.map((slotNumber) => {
          const entry = entryBySlot.get(slotNumber);
          const amountMinor = entry
            ? entry.amount_minor
            : slotAmountMinor(challenge.minimum_amount_minor, challenge.increment_minor, slotNumber);
          const disabled = !entry && !canSave;
          const label = entry
            ? `Saved slot ${slotNumber}, ${formatMoney(amountMinor, challenge.currency)}, saved ${formatSavedDate(entry.saved_on, locale)}. Undo this saving.`
            : `Pending slot ${slotNumber}, ${formatMoney(amountMinor, challenge.currency)}.${disabled ? " Saving has not opened." : " Mark as saved."}`;

          return (
            <li key={slotNumber}>
              <SlotCell
                slotNumber={slotNumber}
                entry={entry}
                amountMinor={amountMinor}
                disabled={disabled}
                label={label}
                currency={challenge.currency}
                celebrating={celebratingSlot === slotNumber}
                onSelect={openSlot}
              />
            </li>
          );
        })}
          </ul>
          {remainingSlots > 0 ? (
            <div ref={loadMoreRef} className="mt-4 text-center">
              <button
                type="button"
                onClick={loadMore}
                className="slot-tile slot-tile-pending touch-target inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center rounded-pill px-4 py-2 text-center text-sm leading-tight font-semibold transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] dark:focus-visible:outline-mint"
              >
                Show {Math.min(SLOT_PAGE_SIZE, remainingSlots)} more slots ({remainingSlots} remaining)
              </button>
            </div>
          ) : null}
        </div>
      </AppViewTransition>

      {selected?.type === "record" ? (
        <RecordDialog
          key={`record-${selected.slotNumber}-${selected.expectedRevision}`}
          challengeId={challenge.id}
          currency={challenge.currency}
          slotNumber={selected.slotNumber}
          amountMinor={selected.amountMinor}
          expectedRevision={selected.expectedRevision}
          onClose={() => setSelected(null)}
          onNotice={handleNotice}
        />
      ) : null}
      {selected?.type === "undo" ? (
        <UndoDialog
          key={`undo-${selected.entry.id}`}
          challengeId={challenge.id}
          currency={challenge.currency}
          slotNumber={selected.slotNumber}
          amountMinor={selected.amountMinor}
          entryId={selected.entry.id}
          expectedRevision={selected.expectedRevision}
          onClose={() => setSelected(null)}
          onNotice={handleNotice}
        />
      ) : null}
    </section>
  );
}

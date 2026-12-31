"use client";

import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState, addTransitionType, ViewTransition } from "react";
import { usePathname } from "next/navigation";
import type { Challenge, SavingsEntry } from "@/lib/types";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import { slotAmountMinor, summarizeChallenge } from "@/lib/savings/calculations";
import GlassTabs from "@/components/ui/GlassTabs";
import RecordDialog from "./RecordDialog";
import UndoDialog from "./UndoDialog";

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 6.2 4.7 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type GridFilter = "pending" | "saved" | "all";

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
      className={`flex min-h-16 w-full cursor-pointer flex-col items-center justify-center rounded-inset border px-1 py-2 text-center transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.96] disabled:cursor-not-allowed dark:focus-visible:outline-mint ${celebrating ? "saved-slot-pop" : ""} ${
        entry
          ? "border-jade bg-jade text-white hover:bg-deep-teal dark:border-mint dark:bg-mint dark:text-deep-teal dark:hover:bg-white"
          : "border-deep-teal/15 bg-white text-deep-teal hover:border-jade hover:bg-jade/5 disabled:border-deep-teal/10 disabled:bg-white/60 disabled:text-deep-teal/45 disabled:hover:border-deep-teal/10 disabled:hover:bg-white/60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-mint dark:hover:bg-white/10 dark:disabled:border-white/10 dark:disabled:bg-white/5 dark:disabled:text-white/40 dark:disabled:hover:border-white/10 dark:disabled:hover:bg-white/5"
      }`}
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
    startTransition(() => {
      addTransitionType("filter-change");
      setFilter(next);
    });
  }, []);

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

      <ViewTransition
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
        {visibleSlots.map((slotNumber) => {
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
        </div>
      </ViewTransition>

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

"use client";

import { useCallback, useMemo, useState } from "react";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import { slotAmountMinor, summarizeChallenge } from "@/lib/savings/calculations";
import RecordDialog from "./RecordDialog";
import UndoDialog from "./UndoDialog";

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 6.2 4.7 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SavingsGrid({ challenge, entries, canSave }) {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const handleNotice = useCallback((message) => setNotice(message), []);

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

  const visibleSlots = slots.filter((slotNumber) => {
    if (filter === "pending") return !entryBySlot.has(slotNumber);
    if (filter === "saved") return entryBySlot.has(slotNumber);
    return true;
  });

  const filters = [
    { id: "all", label: "All", count: challenge.slot_count },
    { id: "pending", label: "Pending", count: summary.remainingSlots },
    { id: "saved", label: "Saved", count: summary.completedSlots },
  ];

  function openSlot(entry, slotNumber, amountMinor) {
    setNotice("");
    setSelected({
      type: entry ? "undo" : "record",
      entry,
      slotNumber,
      amountMinor,
      expectedRevision: challenge.revision,
    });
  }

  return (
    <section aria-labelledby="slots-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="slots-heading" className="text-xl font-bold tracking-tight">Choose an amount</h2>
          <p className="mt-1 text-sm opacity-70">Select an unused slot when you have set the amount aside.</p>
        </div>
        <div
          role="group"
          aria-label="Filter slots"
          className="flex gap-1 rounded-full border border-deep-teal/10 bg-white p-1 dark:border-white/10 dark:bg-white/5"
        >
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`min-h-10 cursor-pointer rounded-full px-3 text-sm font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:focus-visible:outline-mint ${
                filter === item.id
                  ? "bg-deep-teal text-white dark:bg-white dark:text-deep-teal"
                  : "text-deep-teal/70 hover:bg-jade/10 dark:text-white/70 dark:hover:bg-white/10"
              }`}
            >
              {item.label}
              <span className="ml-1 text-xs opacity-75">{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div role="status" aria-live="polite" className="mt-3 min-h-6 text-sm font-semibold text-jade dark:text-mint">
        {notice}
      </div>

      {visibleSlots.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-deep-teal/15 p-6 text-center text-sm opacity-70 dark:border-white/15">
          {filter === "saved" ? "No slots are saved yet." : "All slots are saved."}
        </p>
      ) : null}

      <ul className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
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
              <button
                type="button"
                disabled={disabled}
                aria-label={label}
                onClick={() => openSlot(entry, slotNumber, amountMinor)}
                className={`flex min-h-16 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border px-1 py-2 text-center transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-not-allowed dark:focus-visible:outline-mint ${
                  entry
                    ? "border-jade bg-jade text-white hover:bg-deep-teal dark:border-mint dark:bg-mint dark:text-deep-teal dark:hover:bg-white"
                    : "border-deep-teal/15 bg-white text-deep-teal hover:border-jade hover:bg-jade/5 disabled:border-deep-teal/10 disabled:bg-white/60 disabled:text-deep-teal/45 disabled:hover:border-deep-teal/10 disabled:hover:bg-white/60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-mint dark:hover:bg-white/10 dark:disabled:border-white/10 dark:disabled:bg-white/5 dark:disabled:text-white/40 dark:disabled:hover:border-white/10 dark:disabled:hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-1 text-[10px] font-semibold leading-none opacity-85">
                  {entry ? <CheckIcon /> : null}
                  <span>{slotNumber}</span>
                </span>
                <span className="mt-1 text-[11px] font-bold leading-tight sm:text-xs">
                  {formatMoney(amountMinor, challenge.currency)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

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

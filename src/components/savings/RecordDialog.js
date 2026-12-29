"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { recordEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

const initialState = { ok: null, status: "idle", close: false, message: "" };

export default function RecordDialog({
  challengeId,
  currency,
  slotNumber,
  amountMinor,
  expectedRevision,
  onClose,
  onNotice,
}) {
  const dialogRef = useRef(null);
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(recordEntryAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!state.close) return;
    if (state.message) onNotice(state.message);
    dialogRef.current?.close();
    router.refresh();
  }, [state, onNotice, router]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="record-dialog-title"
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-6">
        <p className="text-sm font-semibold text-jade tabular-nums dark:text-mint">
          Slot {slotNumber} · {formatMoney(amountMinor, currency)}
        </p>
        <h2 id="record-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Mark as saved?
        </h2>
        <p className="mt-3 text-sm leading-relaxed tabular-nums opacity-75">
          This records that you set aside {formatMoney(amountMinor, currency)} elsewhere.
          SaveLoop doesn&apos;t move money.
        </p>
        {!state.close && state.message ? (
          <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {state.message}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <input type="hidden" name="challengeId" value={challengeId} />
          <input type="hidden" name="slotNumber" value={slotNumber} />
          <input type="hidden" name="expectedRevision" value={expectedRevision} />
          <GlassPill className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={`${glassPillItemClass} min-h-12 px-5`}
            >
              Cancel
            </button>
          </GlassPill>
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="min-h-12 cursor-pointer rounded-pill bg-jade px-5 text-sm font-semibold text-white transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
          >
            {isPending ? "Saving..." : "Mark as saved"}
          </button>
        </form>
      </GlassSurface>
    </dialog>
  );
}

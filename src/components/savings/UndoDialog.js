"use client";

import { useActionState, useEffect, useRef } from "react";
import { undoEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

const initialState = { ok: null, status: "idle", close: false, message: "" };

export default function UndoDialog({
  challengeId,
  currency,
  slotNumber,
  amountMinor,
  entryId,
  expectedRevision,
  onClose,
  onNotice,
}) {
  const dialogRef = useRef(null);
  const [state, formAction, isPending] = useActionState(undoEntryAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!state.close) return;
    if (state.message) onNotice(state.message);
    dialogRef.current?.close();
  }, [state, onNotice]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="undo-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/55 dark:text-white"
    >
      <GlassSurface
        elevated
        blur={3}
        refraction={80}
        bezel={20}
        frost={0.9}
        className="w-full"
        contentClassName="p-6"
      >
        <p className="text-sm font-semibold text-jade dark:text-mint">
          Slot {slotNumber} · {formatMoney(amountMinor, currency)}
        </p>
        <h2 id="undo-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Undo this saving?
        </h2>
        <p className="mt-3 text-sm leading-relaxed opacity-75">
          This removes the saved entry for Slot {slotNumber} from your total. You can mark it saved again later.
        </p>
        {!state.close && state.message ? (
          <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {state.message}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <input type="hidden" name="challengeId" value={challengeId} />
          <input type="hidden" name="entryId" value={entryId} />
          <input type="hidden" name="expectedRevision" value={expectedRevision} />
          <GlassPill className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={`${glassPillItemClass} min-h-12 px-5`}
            >
              Keep it saved
            </button>
          </GlassPill>
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="min-h-12 cursor-pointer rounded-full bg-gold px-5 text-sm font-semibold text-deep-teal transition hover:bg-deep-teal hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 dark:hover:bg-white dark:focus-visible:outline-mint"
          >
            {isPending ? "Undoing..." : "Undo saving"}
          </button>
        </form>
      </GlassSurface>
    </dialog>
  );
}

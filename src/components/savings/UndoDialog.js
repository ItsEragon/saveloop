"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { undoEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import GlassPill from "@/components/ui/GlassPill";
import { glassDangerItemClass, glassPillItemClass } from "@/components/ui/glassStyles";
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
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(undoEntryAction, initialState);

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
      aria-labelledby="undo-dialog-title"
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-6">
        <p className="text-sm font-semibold text-jade tabular-nums dark:text-mint">
          Slot {slotNumber} · {formatMoney(amountMinor, currency)}
        </p>
        <h2 id="undo-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Undo this saving?
        </h2>
        <p className="mt-3 text-sm leading-relaxed opacity-75">
          This removes the saved entry for Slot {slotNumber} from your total. You can mark it saved again later.
        </p>
        {!state.close && state.message ? (
          <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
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
          <GlassPill tone="danger" className="w-full sm:w-auto">
            <button
              type="submit"
              disabled={isPending}
              aria-busy={isPending}
              className={`${glassDangerItemClass} min-h-12`}
            >
              {isPending ? "Undoing..." : "Undo saving"}
            </button>
          </GlassPill>
        </form>
      </GlassSurface>
    </dialog>
  );
}

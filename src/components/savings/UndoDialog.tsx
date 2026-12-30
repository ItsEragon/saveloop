"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { undoEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import DialogActions from "@/components/ui/DialogActions";
import GlassDialog, { useGlassDialog } from "@/components/ui/GlassDialog";
import GlassPill from "@/components/ui/GlassPill";
import { dialogDangerButtonClass, dialogGlassButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", close: false, message: "" };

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
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(undoEntryAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.close;

  useEffect(() => {
    if (!state.close) return;
    if (state.message) onNotice(state.message);
    router.refresh();
  }, [state.close, state.message, onNotice, router]);

  return (
    <GlassDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
      labelledBy="undo-dialog-title"
    >
      <p className="text-sm font-semibold text-jade tabular-nums dark:text-mint">
        Slot {slotNumber} · {formatMoney(amountMinor, currency)}
      </p>
      <h2 id="undo-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
        Undo this saving?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">
        This removes the saved entry for Slot {slotNumber} from your total. You can mark it saved again later.
      </p>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <DialogActions action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="entryId" value={entryId} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <GlassPill className="w-full sm:w-auto">
          <button
            type="button"
            onClick={() => dialog.setOpen(false)}
            className={dialogGlassButtonClass}
          >
            Keep it saved
          </button>
        </GlassPill>
        <GlassPill tone="danger" className="w-full sm:w-auto">
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className={dialogDangerButtonClass}
          >
            {isPending ? "Undoing..." : "Undo saving"}
          </button>
        </GlassPill>
      </DialogActions>
    </GlassDialog>
  );
}

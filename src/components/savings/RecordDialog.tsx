"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { recordEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import DialogActions from "@/components/ui/DialogActions";
import GlassDialog, { useGlassDialog } from "@/components/ui/GlassDialog";
import GlassPill from "@/components/ui/GlassPill";
import { dialogGlassButtonClass, dialogPrimaryButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", close: false, message: "" };

export default function RecordDialog({
  challengeId,
  currency,
  slotNumber,
  amountMinor,
  expectedRevision,
  onClose,
  onNotice,
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(recordEntryAction, initialState);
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
      labelledBy="record-dialog-title"
    >
      <p className="text-sm font-semibold text-jade tabular-nums dark:text-mint">
        Slot {slotNumber} · {formatMoney(amountMinor, currency)}
      </p>
      <h2 id="record-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
        Mark as saved?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted tabular-nums dark:text-muted-dark">
        This records that you set aside {formatMoney(amountMinor, currency)} elsewhere.
        SaveLoop doesn&apos;t move money.
      </p>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <DialogActions action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="slotNumber" value={slotNumber} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <GlassPill className="w-full sm:w-auto">
          <button
            type="button"
            onClick={() => dialog.setOpen(false)}
            className={dialogGlassButtonClass}
          >
            Cancel
          </button>
        </GlassPill>
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className={dialogPrimaryButtonClass}
        >
          {isPending ? "Saving..." : "Mark as saved"}
        </button>
      </DialogActions>
    </GlassDialog>
  );
}

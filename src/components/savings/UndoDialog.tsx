"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { undoEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import AppAlertDialog, { useAppDialog } from "@/components/ui/AppDialog";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";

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
  const dialog = useAppDialog(onClose);
  const open = dialog.open && !state.close;

  useEffect(() => {
    if (!state.close) return;
    if (state.message) onNotice(state.message);
    router.refresh();
  }, [state.close, state.message, onNotice, router]);

  return (
    <AppAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <GlassDialogTitle>Undo this saving?</GlassDialogTitle>
      <GlassDialogDescription>
        This removes the saved {formatMoney(amountMinor, currency)} entry for Slot {slotNumber} from
        your total. You can mark it saved again later.
      </GlassDialogDescription>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="entryId" value={entryId} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <GlassDialogFooter>
          <GlassDialogClose>Keep it saved</GlassDialogClose>
          <GlassDialogClose type="submit" variant="solid" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Undoing..." : "Undo saving"}
          </GlassDialogClose>
        </GlassDialogFooter>
      </form>
    </AppAlertDialog>
  );
}

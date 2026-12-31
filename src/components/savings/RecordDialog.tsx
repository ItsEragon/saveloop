"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { recordEntryAction } from "@/app/actions";
import { formatMoney } from "@/lib/savings/currency";
import GlassAlertDialog, { useGlassDialog } from "@/components/ui/GlassAlertDialog";
import { Button } from "@/components/ui/liqui/button";
import {
  AlertDialogActions,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/liqui/alert-dialog";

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
    <GlassAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <p className="mb-1.5 text-[13px] font-semibold text-jade tabular-nums dark:text-mint">
        Slot {slotNumber} · {formatMoney(amountMinor, currency)}
      </p>
      <AlertDialogTitle>Mark as saved?</AlertDialogTitle>
      <AlertDialogDescription>
        This records that you set aside {formatMoney(amountMinor, currency)} elsewhere.
        SaveLoop doesn&apos;t move money.
      </AlertDialogDescription>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="slotNumber" value={slotNumber} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <AlertDialogActions className="flex-wrap">
          <AlertDialogClose nativeButton={false} render={<Button>Cancel</Button>} />
          <Button type="submit" variant="accent" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Saving..." : "Mark as saved"}
          </Button>
        </AlertDialogActions>
      </form>
    </GlassAlertDialog>
  );
}

"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { resetChallengeAction } from "@/app/actions";
import GlassAlertDialog, { useGlassDialog } from "@/components/ui/GlassAlertDialog";
import {
  AlertDialogActions,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/liqui/alert-dialog";
import Button from "@/components/ui/Button";

const initialState = { ok: false, status: "idle", message: "" };

function ResetDialog({ challengeId, expectedRevision, onClose, title, description, confirmLabel }) {
  const [state, formAction, isPending] = useActionState(resetChallengeAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.ok;

  return (
    <GlassAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <AlertDialogTitle>{title}</AlertDialogTitle>
      <AlertDialogDescription>{description}</AlertDialogDescription>
      {state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <AlertDialogActions className="flex-wrap">
          <AlertDialogClose nativeButton={false} render={<Button>Keep challenge</Button>} />
          <Button type="submit" variant="danger" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Deleting..." : confirmLabel}
          </Button>
        </AlertDialogActions>
      </form>
    </GlassAlertDialog>
  );
}

export default function ResetChallengeButton({
  challengeId,
  expectedRevision,
  triggerLabel = "Delete empty challenge",
  title = "Delete this empty challenge?",
  description = "This removes the empty challenge. No savings have been recorded. This cannot be undone.",
  confirmLabel = "Delete challenge",
  quiet = false,
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <>
      <Button
        type="button"
        variant={quiet ? "glass" : "danger"}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>
      {open ? (
        <ResetDialog
          key={expectedRevision}
          challengeId={challengeId}
          expectedRevision={expectedRevision}
          title={title}
          description={description}
          confirmLabel={confirmLabel}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

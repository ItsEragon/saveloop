"use client";

import { useActionState, useState } from "react";
import { requestAccountDeletionAction } from "@/app/settings/actions";
import GlassAlertDialog, { useGlassDialog } from "@/components/ui/GlassAlertDialog";
import GlassPill from "@/components/ui/GlassPill";
import { Button } from "@/components/ui/liqui/button";
import {
  AlertDialogActions,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/liqui/alert-dialog";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", message: "" };

function DeleteAccountDialog({ onClose }) {
  const [state, formAction, isPending] = useActionState(requestAccountDeletionAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.ok;

  return (
    <GlassAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <p className="mb-1.5 text-[13px] font-semibold text-red-700 dark:text-red-300">Account deletion</p>
      <AlertDialogTitle>Delete your account?</AlertDialogTitle>
      <AlertDialogDescription>
        Your data is not deleted immediately. You have 30 days to sign in again and choose{" "}
        <span className="font-semibold text-deep-teal dark:text-white">Keep my account</span>. After 30 days, your account and all saved
        entries are permanently deleted. Download a backup first if you may want to restore it later.
      </AlertDialogDescription>
      {state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="confirm" value="delete" />
        <AlertDialogActions className="flex-wrap">
          <AlertDialogClose nativeButton={false} render={<Button>Keep account</Button>} />
          <Button type="submit" variant="danger" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Scheduling..." : "Delete account"}
          </Button>
        </AlertDialogActions>
      </form>
    </GlassAlertDialog>
  );
}

export default function DeleteAccountButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlassPill>
        <button type="button" onClick={() => setOpen(true)} className={glassPillButtonClass}>
          Delete account
        </button>
      </GlassPill>
      {open ? <DeleteAccountDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}

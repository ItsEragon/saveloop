"use client";

import { useActionState, useState } from "react";
import { requestAccountDeletionAction } from "@/app/settings/actions";
import DialogActions from "@/components/ui/DialogActions";
import GlassDialog, { useGlassDialog } from "@/components/ui/GlassDialog";
import GlassPill from "@/components/ui/GlassPill";
import { dialogDangerButtonClass, dialogGlassButtonClass, glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", message: "" };

function DeleteAccountDialog({ onClose }) {
  const [state, formAction, isPending] = useActionState(requestAccountDeletionAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.ok;

  return (
    <GlassDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
      labelledBy="delete-account-dialog-title"
    >
      <p className="text-sm font-semibold text-red-700 dark:text-red-300">Account deletion</p>
      <h2 id="delete-account-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
        Delete your account?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">
        Your data is not deleted immediately. You have 30 days to sign in again and choose{" "}
        <span className="font-semibold text-deep-teal dark:text-white">Keep my account</span>. After 30 days, your account and all saved
        entries are permanently deleted. Download a backup first if you may want to restore it later.
      </p>
      {state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <DialogActions action={formAction}>
        <input type="hidden" name="confirm" value="delete" />
        <GlassPill className="w-full sm:w-auto">
          <button
            type="button"
            onClick={() => dialog.setOpen(false)}
            className={dialogGlassButtonClass}
          >
            Keep account
          </button>
        </GlassPill>
        <GlassPill tone="danger" className="w-full sm:w-auto">
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className={dialogDangerButtonClass}
          >
            {isPending ? "Scheduling..." : "Delete account"}
          </button>
        </GlassPill>
      </DialogActions>
    </GlassDialog>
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

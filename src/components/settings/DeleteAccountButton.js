"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { requestAccountDeletionAction } from "@/app/settings/actions";
import DialogActions from "@/components/ui/DialogActions";
import GlassPill from "@/components/ui/GlassPill";
import { dialogDangerButtonClass, dialogGlassButtonClass, glassPillButtonClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

const initialState = { ok: null, status: "idle", message: "" };

function DeleteAccountDialog({ onClose }) {
  const dialogRef = useRef(null);
  const [state, formAction, isPending] = useActionState(requestAccountDeletionAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="delete-account-dialog-title"
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-5 sm:p-6">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">Account deletion</p>
        <h2 id="delete-account-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Delete your account?
        </h2>
        <p className="mt-3 text-sm leading-relaxed opacity-75">
          Your data is not deleted immediately. You have 30 days to sign in again and choose{" "}
          <span className="font-semibold">Keep my account</span>. After 30 days, your account and all saved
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
              onClick={() => dialogRef.current?.close()}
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
      </GlassSurface>
    </dialog>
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

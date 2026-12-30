"use client";

import { useActionState, useState } from "react";
import { resetChallengeAction } from "@/app/actions";
import DialogActions from "@/components/ui/DialogActions";
import GlassDialog, { useGlassDialog } from "@/components/ui/GlassDialog";
import GlassPill from "@/components/ui/GlassPill";
import { dialogDangerButtonClass, dialogGlassButtonClass, glassPillButtonClass, quietActionClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", message: "" };

function ResetDialog({ challengeId, expectedRevision, onClose, title, description, confirmLabel }) {
  const [state, formAction, isPending] = useActionState(resetChallengeAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.ok;

  return (
    <GlassDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
      labelledBy="reset-dialog-title"
    >
      <p className="text-sm font-semibold text-jade dark:text-mint">Empty challenge</p>
      <h2 id="reset-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">
        {description}
      </p>
      {state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <DialogActions action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <input type="hidden" name="expectedRevision" value={expectedRevision} />
        <GlassPill className="w-full sm:w-auto">
          <button
            type="button"
            onClick={() => dialog.setOpen(false)}
            className={dialogGlassButtonClass}
          >
            Keep challenge
          </button>
        </GlassPill>
        <GlassPill tone="danger" className="w-full sm:w-auto">
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className={dialogDangerButtonClass}
          >
            {isPending ? "Deleting..." : confirmLabel}
          </button>
        </GlassPill>
      </DialogActions>
    </GlassDialog>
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
  const [open, setOpen] = useState(false);
  return (
    <>
      {quiet ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={quietActionClass}
        >
          {triggerLabel}
        </button>
      ) : (
        <GlassPill>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={glassPillButtonClass}
          >
            {triggerLabel}
          </button>
        </GlassPill>
      )}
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

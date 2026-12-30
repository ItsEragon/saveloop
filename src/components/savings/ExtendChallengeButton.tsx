"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { extendChallengeAction } from "@/app/actions";
import { endDateForSlots, formatSavedDate } from "@/lib/savings/dates";
import { localeForCurrency } from "@/lib/savings/currency";
import DialogActions from "@/components/ui/DialogActions";
import GlassDialog, { useGlassDialog } from "@/components/ui/GlassDialog";
import GlassPill from "@/components/ui/GlassPill";
import { dialogGlassButtonClass, glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", close: false, message: "" };

function ExtendDialog({ challenge, nextTemplate, onClose }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(extendChallengeAction, initialState);
  const dialog = useGlassDialog(onClose);
  const open = dialog.open && !state.close;
  const locale = localeForCurrency(challenge.currency);
  const newEndDate = endDateForSlots(challenge.start_date, nextTemplate.slots) ?? challenge.end_date;
  const addedSlots = nextTemplate.slots - challenge.slot_count;

  useEffect(() => {
    if (state.close) router.refresh();
  }, [state.close, router]);

  return (
    <GlassDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
      labelledBy="extend-dialog-title"
    >
      <p className="text-sm font-semibold text-jade dark:text-mint">
        {challenge.slot_count} → {nextTemplate.slots} slots
      </p>
      <h2 id="extend-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
        Extend to {nextTemplate.label}?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">
        This adds {addedSlots} new slots ({challenge.slot_count + 1}–{nextTemplate.slots}) and moves
        the planned end date to {formatSavedDate(newEndDate, locale)}. Every saved entry stays in
        place. You can extend again until the last day.
      </p>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <DialogActions action={formAction}>
        <input type="hidden" name="challengeId" value={challenge.id} />
        <input type="hidden" name="expectedRevision" value={challenge.revision} />
        <GlassPill className="w-full sm:w-auto">
          <button
            type="button"
            onClick={() => dialog.setOpen(false)}
            className={dialogGlassButtonClass}
          >
            Not now
          </button>
        </GlassPill>
        <GlassPill className="w-full sm:w-auto">
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className={dialogGlassButtonClass}
          >
            {isPending ? "Extending..." : `Extend to ${nextTemplate.shortLabel}`}
          </button>
        </GlassPill>
      </DialogActions>
    </GlassDialog>
  );
}

export default function ExtendChallengeButton({
  challenge,
  nextTemplate,
  className = "",
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  if (!nextTemplate) return null;
  return (
    <>
      <GlassPill className={className}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${glassPillButtonClass} ${compact ? "px-2.5 min-[390px]:px-3 sm:px-5" : ""}`}
        >
          Extend to {nextTemplate.shortLabel}
        </button>
      </GlassPill>
      {open ? (
        <ExtendDialog
          key={`${challenge.id}-${challenge.revision}`}
          challenge={challenge}
          nextTemplate={nextTemplate}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

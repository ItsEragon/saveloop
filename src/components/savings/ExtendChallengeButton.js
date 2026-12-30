"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { extendChallengeAction } from "@/app/actions";
import { endDateForSlots, formatSavedDate } from "@/lib/savings/dates";
import { localeForCurrency } from "@/lib/savings/currency";
import DialogActions from "@/components/ui/DialogActions";
import GlassPill from "@/components/ui/GlassPill";
import { dialogGlassButtonClass, glassPillButtonClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

const initialState = { ok: null, status: "idle", close: false, message: "" };

function ExtendDialog({ challenge, nextTemplate, onClose }) {
  const dialogRef = useRef(null);
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(extendChallengeAction, initialState);
  const locale = localeForCurrency(challenge.currency);
  const newEndDate = endDateForSlots(challenge.start_date, nextTemplate.slots);
  const addedSlots = nextTemplate.slots - challenge.slot_count;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!state.close) return;
    dialogRef.current?.close();
    router.refresh();
  }, [state, router]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="extend-dialog-title"
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-5 sm:p-6">
        <p className="text-sm font-semibold text-jade dark:text-mint">
          {challenge.slot_count} → {nextTemplate.slots} slots
        </p>
        <h2 id="extend-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Extend to {nextTemplate.label}?
        </h2>
        <p className="mt-3 text-sm leading-relaxed opacity-75">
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
              onClick={() => dialogRef.current?.close()}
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
      </GlassSurface>
    </dialog>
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

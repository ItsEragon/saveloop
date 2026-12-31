"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { extendChallengeAction } from "@/app/actions";
import { endDateForSlots, formatSavedDate } from "@/lib/savings/dates";
import { localeForCurrency } from "@/lib/savings/currency";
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
    <GlassAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <p className="mb-1.5 text-[13px] font-semibold text-jade dark:text-mint">
        {challenge.slot_count} → {nextTemplate.slots} slots
      </p>
      <AlertDialogTitle>Extend to {nextTemplate.label}?</AlertDialogTitle>
      <AlertDialogDescription>
        This adds {addedSlots} new slots ({challenge.slot_count + 1}–{nextTemplate.slots}) and moves
        the planned end date to {formatSavedDate(newEndDate, locale)}. Every saved entry stays in
        place. You can extend again until the last day.
      </AlertDialogDescription>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challenge.id} />
        <input type="hidden" name="expectedRevision" value={challenge.revision} />
        <AlertDialogActions className="flex-wrap">
          <AlertDialogClose nativeButton={false} render={<Button>Not now</Button>} />
          <Button type="submit" variant="accent" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Extending..." : `Extend to ${nextTemplate.shortLabel}`}
          </Button>
        </AlertDialogActions>
      </form>
    </GlassAlertDialog>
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

"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { extendChallengeAction } from "@/app/actions";
import { endDateForSlots, formatSavedDate } from "@/lib/savings/dates";
import { localeForCurrency } from "@/lib/savings/currency";
import AppAlertDialog, { useAppDialog } from "@/components/ui/AppDialog";
import Button from "@/components/ui/Button";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";

const initialState = { ok: false, status: "idle", close: false, message: "" };

function ExtendDialog({ challenge, nextTemplate, onClose }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(extendChallengeAction, initialState);
  const dialog = useAppDialog(onClose);
  const open = dialog.open && !state.close;
  const locale = localeForCurrency(challenge.currency);
  const newEndDate = endDateForSlots(challenge.start_date, nextTemplate.slots) ?? challenge.end_date;
  const addedSlots = nextTemplate.slots - challenge.slot_count;

  useEffect(() => {
    if (state.close) router.refresh();
  }, [state.close, router]);

  return (
    <AppAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <GlassDialogTitle>Extend to {nextTemplate.label}?</GlassDialogTitle>
      <GlassDialogDescription>
        This adds {addedSlots} new slots ({challenge.slot_count + 1}–{nextTemplate.slots}) and moves
        the planned end date to {formatSavedDate(newEndDate, locale)}. Every saved entry stays in
        place. You can extend again until the last day.
      </GlassDialogDescription>
      {!state.close && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challenge.id} />
        <input type="hidden" name="expectedRevision" value={challenge.revision} />
        <GlassDialogFooter>
          <GlassDialogClose>Not now</GlassDialogClose>
          <GlassDialogClose type="submit" variant="solid" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Extending..." : `Extend to ${nextTemplate.shortLabel}`}
          </GlassDialogClose>
        </GlassDialogFooter>
      </form>
    </AppAlertDialog>
  );
}

export default function ExtendChallengeButton({ challenge, nextTemplate, className = "" }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  if (!nextTemplate) return null;
  return (
    <>
      <Button type="button" className={className} onClick={() => setOpen(true)}>
        Extend to {nextTemplate.shortLabel}
      </Button>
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

"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { acknowledgeMilestonesAction } from "@/app/actions";
import GlassAlertDialog from "@/components/ui/GlassAlertDialog";
import { Button } from "@/components/ui/liqui/button";
import {
  AlertDialogActions,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/liqui/alert-dialog";
import type { Milestone } from "@/lib/types";

const initialState = { ok: false, status: "idle", message: "" };

function MedalIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <circle cx="12" cy="9" r="5" />
      <path d="M8.7 13.3 6.8 21l5.2-2.9L17.2 21l-1.9-7.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MilestoneCelebration({ challengeId, milestones = [] }: { challengeId: string; milestones?: Milestone[] }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(acknowledgeMilestonesAction, initialState);

  if (milestones.length === 0) return null;
  const heading = milestones.length === 1
    ? milestones[0].title
    : `${milestones.length} milestones reached`;

  return (
    <GlassAlertDialog
      open={!state.ok}
      onOpenChangeComplete={(next) => {
        if (!next) router.refresh();
      }}
    >
      <div className="flex size-16 items-center justify-center rounded-pill border border-jade/30 bg-jade/10 text-jade dark:border-mint/30 dark:bg-mint/10 dark:text-mint">
        <MedalIcon />
      </div>
      <p className="mt-4 mb-1.5 text-[13px] font-semibold text-jade dark:text-mint">Milestone reached</p>
      <AlertDialogTitle>{heading}</AlertDialogTitle>
      {milestones.length === 1 ? (
        <AlertDialogDescription>{milestones[0].description}</AlertDialogDescription>
      ) : (
        <ul className="mt-2 space-y-2">
          {milestones.map((milestone) => (
            <li key={milestone.id} className="rounded-inset bg-jade/5 px-3 py-2 dark:bg-white/5">
              <p className="text-[13px] font-semibold">{milestone.title}</p>
              <p className="text-xs leading-relaxed text-[var(--lq-text-dim)]">{milestone.description}</p>
            </li>
          ))}
        </ul>
      )}
      {state.status === "error" && state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="challengeId" value={challengeId} />
        {milestones.map((milestone) => (
          <input key={milestone.id} type="hidden" name="milestoneKey" value={milestone.id} />
        ))}
        <AlertDialogActions className="flex-wrap">
          <Button type="submit" variant="accent" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Saving..." : "Keep going"}
          </Button>
        </AlertDialogActions>
      </form>
    </GlassAlertDialog>
  );
}

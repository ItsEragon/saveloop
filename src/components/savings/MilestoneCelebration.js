"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { acknowledgeMilestonesAction } from "@/app/actions";
import GlassSurface from "@/components/ui/GlassSurface";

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

export default function MilestoneCelebration({ challengeId, milestones = [] }) {
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(acknowledgeMilestonesAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (milestones.length > 0 && dialog && !dialog.open) dialog.showModal();
  }, [milestones.length]);

  useEffect(() => {
    if (!state.ok) return;
    dialogRef.current?.close();
    router.refresh();
  }, [state, router]);

  if (milestones.length === 0) return null;
  const heading = milestones.length === 1
    ? milestones[0].title
    : `${milestones.length} milestones reached`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="milestone-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }}
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-5 text-center sm:p-6">
        <div className="mx-auto flex size-16 items-center justify-center rounded-pill border border-jade/30 bg-jade/10 text-jade dark:border-mint/30 dark:bg-mint/10 dark:text-mint">
          <MedalIcon />
        </div>
        <p className="mt-4 text-sm font-semibold text-jade dark:text-mint">Milestone reached</p>
        <h2 id="milestone-dialog-title" className="mt-1 text-2xl font-bold tracking-tight">
          {heading}
        </h2>
        {milestones.length === 1 ? (
          <p className="mt-2 text-sm leading-relaxed opacity-75">{milestones[0].description}</p>
        ) : (
          <ul className="mt-4 space-y-2 text-left">
            {milestones.map((milestone) => (
              <li key={milestone.id} className="rounded-inset bg-jade/5 px-3 py-2 dark:bg-white/5">
                <p className="text-sm font-semibold">{milestone.title}</p>
                <p className="text-xs leading-relaxed opacity-70">{milestone.description}</p>
              </li>
            ))}
          </ul>
        )}
        {state.status === "error" && state.message ? (
          <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {state.message}
          </p>
        ) : null}
        <form ref={formRef} action={formAction} className="mt-6">
          <input type="hidden" name="challengeId" value={challengeId} />
          {milestones.map((milestone) => (
            <input key={milestone.id} type="hidden" name="milestoneKey" value={milestone.id} />
          ))}
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-pill bg-jade px-5 font-semibold text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
          >
            {isPending ? "Saving..." : "Keep going"}
          </button>
        </form>
      </GlassSurface>
    </dialog>
  );
}

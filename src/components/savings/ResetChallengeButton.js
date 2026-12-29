"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { resetChallengeAction } from "@/app/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassDangerItemClass, glassPillItemClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

const initialState = { ok: null, status: "idle", message: "" };

function ResetDialog({ challengeId, expectedRevision, onClose }) {
  const dialogRef = useRef(null);
  const [state, formAction, isPending] = useActionState(resetChallengeAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="reset-dialog-title"
      className="glass-dialog m-auto w-[calc(100%-2rem)] max-w-sm border-0 bg-transparent p-0 text-deep-teal shadow-none backdrop:bg-deep-teal/40 dark:text-white dark:backdrop:bg-black/55"
    >
      <GlassSurface elevated className="w-full" contentClassName="p-6">
        <p className="text-sm font-semibold text-jade dark:text-mint">Empty challenge</p>
        <h2 id="reset-dialog-title" className="mt-2 text-2xl font-bold tracking-tight">
          Reset this challenge?
        </h2>
        <p className="mt-3 text-sm leading-relaxed opacity-75">
          This removes the empty challenge and returns you to setup so you can change its name,
          currency, dates or time zone. No savings have been recorded. This cannot be undone.
        </p>
        {state.message ? (
          <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {state.message}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <input type="hidden" name="challengeId" value={challengeId} />
          <input type="hidden" name="expectedRevision" value={expectedRevision} />
          <GlassPill className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={`${glassPillItemClass} min-h-12 px-5`}
            >
              Keep challenge
            </button>
          </GlassPill>
          <GlassPill tone="danger" className="w-full sm:w-auto">
            <button
              type="submit"
              disabled={isPending}
              aria-busy={isPending}
              className={`${glassDangerItemClass} min-h-12`}
            >
              {isPending ? "Resetting..." : "Reset challenge"}
            </button>
          </GlassPill>
        </form>
      </GlassSurface>
    </dialog>
  );
}

export default function ResetChallengeButton({ challengeId, expectedRevision }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlassPill>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${glassPillItemClass} min-h-11 px-4`}
        >
          Reset challenge
        </button>
      </GlassPill>
      {open ? (
        <ResetDialog
          key={expectedRevision}
          challengeId={challengeId}
          expectedRevision={expectedRevision}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

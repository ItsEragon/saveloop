"use client";

import { useActionState } from "react";
import { restoreBackupAction } from "@/app/settings/actions";
import { fieldBaseClass } from "@/components/ui/fields";

const initialState = { ok: false, status: "idle", message: "" } as const;

export default function RestoreBackupForm() {
  const [state, formAction, isPending] = useActionState(restoreBackupAction, initialState);

  return (
    <form action={formAction} noValidate className="mt-4 space-y-4">
      <div className="min-w-0">
        <label htmlFor="backupFile" className="block text-sm font-semibold">
          Backup file
        </label>
        <input
          id="backupFile"
          name="backupFile"
          type="file"
          accept=".json,application/json"
          required
          aria-invalid={state.status === "invalid"}
          aria-describedby="backupFile-hint"
          className={`mt-1.5 cursor-pointer ${fieldBaseClass} py-2.5 text-sm file:mr-3 file:cursor-pointer file:rounded-pill file:border-0 file:bg-jade/10 file:px-3 file:py-1.5 file:font-semibold file:text-jade dark:file:bg-white/10 dark:file:text-mint`}
        />
        <p id="backupFile-hint" className="mt-1.5 text-sm opacity-70">
          Choose a SaveLoop JSON backup, up to 512 KB.
        </p>
      </div>
      {state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-pill bg-jade px-5 text-sm font-semibold text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] sm:w-auto dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
      >
        {isPending ? "Restoring..." : "Restore backup"}
      </button>
    </form>
  );
}

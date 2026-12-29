"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { setChallengeArchivedAction } from "@/app/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: null, status: "idle", message: "" };

export default function ArchiveChallengeButton({ challengeId, expectedRevision, archived = false }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(setChallengeArchivedAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction}>
      <input type="hidden" name="challengeId" value={challengeId} />
      <input type="hidden" name="expectedRevision" value={expectedRevision} />
      <input type="hidden" name="archived" value={archived ? "true" : "false"} />
      <GlassPill>
        <button
          type="submit"
          disabled={isPending || state.ok}
          aria-busy={isPending}
          className={glassPillButtonClass}
        >
          {state.ok
            ? archived ? "Unarchiving..." : "Archiving..."
            : isPending
              ? "Updating..."
              : archived ? "Unarchive" : "Archive"}
        </button>
      </GlassPill>
      {state.status !== "idle" && state.message && !state.ok ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { setActiveChallengeAction } from "@/app/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: null, status: "idle", message: "" };

export default function SetActiveChallengeButton({ challengeId }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(setActiveChallengeAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction}>
      <input type="hidden" name="challengeId" value={challengeId} />
      <GlassPill>
        <button
          type="submit"
          disabled={isPending || state.ok}
          aria-busy={isPending}
          className={glassPillButtonClass}
        >
          {state.ok ? "Setting active..." : isPending ? "Setting active..." : "Set active"}
        </button>
      </GlassPill>
      {state.status === "error" || state.status === "not_found" ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { setActiveChallengeAction } from "@/app/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass, primaryPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", message: "" };

export default function SetActiveChallengeButton({
  challengeId,
  label = "Set active",
  className = "",
  compact = false,
  primary = false,
  fill = false,
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(setActiveChallengeAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const padding = compact ? "px-2.5 min-[390px]:px-3 sm:px-5" : "";
  const buttonClass = primary
    ? `${primaryPillButtonClass} ${fill ? "w-full sm:w-auto" : ""} ${padding}`
    : `${glassPillButtonClass} ${padding}`;

  return (
    <form action={formAction} className={className}>
      <input type="hidden" name="challengeId" value={challengeId} />
      {primary ? (
        <button
          type="submit"
          disabled={isPending || state.ok}
          aria-busy={isPending}
          className={buttonClass}
        >
          {state.ok || isPending ? "Setting active..." : label}
        </button>
      ) : (
        <GlassPill className={className}>
          <button
            type="submit"
            disabled={isPending || state.ok}
            aria-busy={isPending}
            className={buttonClass}
          >
            {state.ok || isPending ? "Setting active..." : label}
          </button>
        </GlassPill>
      )}
      {state.status === "error" || state.status === "not_found" ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

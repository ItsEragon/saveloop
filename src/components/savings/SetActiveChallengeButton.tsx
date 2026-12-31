"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { setActiveChallengeAction } from "@/app/actions";
import Button from "@/components/ui/Button";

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
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);


  return (
    <form ref={formRef} action={formAction} className={className}>
      <input type="hidden" name="challengeId" value={challengeId} />
      <Button
        type="button"
        variant={primary ? "accent" : "glass"}
        size={compact ? "sm" : "md"}
        disabled={isPending || state.ok}
        aria-busy={isPending}
        className={fill ? "w-full sm:w-auto" : ""}
        onClick={() => formRef.current?.requestSubmit()}
      >
        {state.ok || isPending ? "Setting active..." : label}
      </Button>
      {state.status === "error" || state.status === "not_found" ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { setChallengeArchivedAction } from "@/app/actions";
import Button from "@/components/ui/Button";

const initialState = { ok: false, status: "idle", message: "" };

export default function ArchiveChallengeButton({
  challengeId,
  expectedRevision,
  archived = false,
  quiet = false,
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(setChallengeArchivedAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const label = state.ok
    ? archived ? "Unarchiving..." : "Archiving..."
    : isPending
      ? "Updating..."
      : archived ? "Unarchive" : "Archive";

  return (
    <form ref={formRef} action={formAction}>
      <input type="hidden" name="challengeId" value={challengeId} />
      <input type="hidden" name="expectedRevision" value={expectedRevision} />
      <input type="hidden" name="archived" value={archived ? "true" : "false"} />
      <Button
        type="button"
        size={quiet ? "sm" : "md"}
        disabled={isPending || state.ok}
        aria-busy={isPending}
        onClick={() => formRef.current?.requestSubmit()}
      >
        {label}
      </Button>
      {state.status !== "idle" && state.message && !state.ok ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

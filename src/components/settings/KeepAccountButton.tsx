"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { keepAccountAction } from "@/app/settings/actions";
import Button from "@/components/ui/Button";

const initialState = { ok: false, status: "idle", message: "" };

export default function KeepAccountButton({ className = "" }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(keepAccountAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className={className}>
      <Button type="submit" variant="accent" disabled={isPending || state.ok} aria-busy={isPending}>
        {state.ok ? "Account kept" : isPending ? "Keeping account..." : "Keep my account"}
      </Button>
      {state.status === "error" && state.message ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

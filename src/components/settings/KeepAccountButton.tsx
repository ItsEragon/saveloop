"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { keepAccountAction } from "@/app/settings/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const initialState = { ok: false, status: "idle", message: "" };

export default function KeepAccountButton({ className = "" }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(keepAccountAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className={className}>
      <GlassPill>
        <button
          type="submit"
          disabled={isPending || state.ok}
          aria-busy={isPending}
          className={glassPillButtonClass}
        >
          {state.ok ? "Account kept" : isPending ? "Keeping account..." : "Keep my account"}
        </button>
      </GlassPill>
      {state.status === "error" && state.message ? (
        <p role="alert" className="mt-2 max-w-sm text-sm font-medium text-red-700 dark:text-red-300">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

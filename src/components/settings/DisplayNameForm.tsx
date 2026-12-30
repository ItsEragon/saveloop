"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateDisplayNameAction } from "@/app/settings/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import { TextField } from "@/components/ui/fields";

const initialState = { ok: false, status: "idle", message: "", displayName: "" };

export default function DisplayNameForm({ initialName = "", googleName = "" }: { initialName?: string; googleName?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [state, formAction, isPending] = useActionState(updateDisplayNameAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const fieldError = state.status === "invalid" ? state.message : undefined;
  const hint = googleName
    ? `Leave empty to use your Google name (${googleName}).`
    : "Leave empty to use your Google name.";

  return (
    <form action={formAction} className="mt-5 max-w-md space-y-4">
      <TextField
        id="displayName"
        name="displayName"
        label="Display name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={80}
        autoComplete="nickname"
        error={fieldError}
        hint={hint}
      />
      {state.status === "saved" && state.message ? (
        <p role="status" className="text-sm font-medium text-jade dark:text-mint">
          {state.message}
        </p>
      ) : null}
      {state.status === "error" && state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <GlassPill>
        <button type="submit" disabled={isPending} aria-busy={isPending} className={glassPillButtonClass}>
          {isPending ? "Saving..." : "Save name"}
        </button>
      </GlassPill>
    </form>
  );
}

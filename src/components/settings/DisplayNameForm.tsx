"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateDisplayNameAction } from "@/app/settings/actions";
import Button from "@/components/ui/Button";
import { Form } from "@/components/ui/liqui/form";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/liqui/field";

const initialState = { ok: false, status: "idle", message: "", displayName: "" };

export default function DisplayNameForm({ initialName = "", googleName = "" }: { initialName?: string; googleName?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [feedbackDismissed, setFeedbackDismissed] = useState(false);
  const [state, formAction, isPending] = useActionState(updateDisplayNameAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const fieldError = state.status === "invalid" && !feedbackDismissed ? state.message : undefined;
  const hint = googleName
    ? `Leave empty to use your Google name (${googleName}).`
    : "Leave empty to use your Google name.";

  return (
    <Form action={formAction} onSubmitCapture={() => setFeedbackDismissed(false)} className="mt-5 max-w-xl">
      <Field name="displayName" invalid={Boolean(fieldError)}>
        <FieldLabel htmlFor="displayName">Display name</FieldLabel>
        <FieldControl
          id="displayName"
          name="displayName"
          value={name}
          onChange={(event) => {
            setFeedbackDismissed(true);
            setName(event.target.value);
          }}
          maxLength={80}
          autoComplete="nickname"
          className="text-base leading-6 sm:text-[13px] sm:leading-[18px]"
        />
        <FieldDescription>{hint}</FieldDescription>
        {fieldError ? <FieldError match>{fieldError}</FieldError> : null}
      </Field>
      {state.status === "saved" && !feedbackDismissed && state.message ? (
        <p role="status" className="text-sm font-medium text-jade dark:text-mint">
          {state.message}
        </p>
      ) : null}
      {state.status === "error" && state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="glass" className="self-start" disabled={isPending} aria-busy={isPending}>
        {isPending ? "Saving..." : "Save name"}
      </Button>
    </Form>
  );
}

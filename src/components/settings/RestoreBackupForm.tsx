"use client";

import { useActionState, useState } from "react";
import { restoreBackupAction } from "@/app/settings/actions";
import Button from "@/components/ui/Button";
import { Form } from "@/components/ui/liqui/form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/liqui/field";
import { Input } from "@/components/ui/liqui/input";

const initialState = { ok: false, status: "idle", message: "" } as const;

export default function RestoreBackupForm() {
  const [state, formAction, isPending] = useActionState(restoreBackupAction, initialState);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const showInvalid = state.status === "invalid" && !errorDismissed;

  return (
    <Form
      action={formAction}
      noValidate
      onSubmitCapture={() => setErrorDismissed(false)}
      className="mt-4"
    >
      <Field name="backupFile" invalid={showInvalid}>
        <FieldLabel htmlFor="backupFile">Backup file</FieldLabel>
        <Input
          id="backupFile"
          name="backupFile"
          type="file"
          accept=".json,application/json"
          required
          aria-invalid={showInvalid}
          aria-describedby="backupFile-hint"
          onChange={() => setErrorDismissed(true)}
          className={showInvalid ? "shadow-[0_0_0_2px_color-mix(in_srgb,var(--lq-danger)_55%,transparent)]" : undefined}
          inputClassName="cursor-pointer py-2 text-base leading-6 sm:text-[13px] sm:leading-[18px] file:mr-3 file:cursor-pointer file:rounded-pill file:border-0 file:bg-deep-teal/[0.06] file:px-3 file:py-1.5 file:font-semibold file:text-deep-teal dark:file:bg-white/10 dark:file:text-white"
        />
        <FieldDescription id="backupFile-hint">
          Choose a SaveLoop JSON backup, up to 512 KB.
        </FieldDescription>
        {showInvalid && state.message ? (
          <FieldError match>{state.message}</FieldError>
        ) : null}
      </Field>
      {state.status !== "invalid" && state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <Button
        type="submit"
        variant="accent"
        disabled={isPending}
        aria-busy={isPending}
        className="w-full self-start sm:w-auto"
      >
        {isPending ? "Restoring..." : "Restore backup"}
      </Button>
    </Form>
  );
}

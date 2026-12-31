"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updatePreferencesAction } from "@/app/settings/actions";
import Button from "@/components/ui/Button";
import GlassSelectField, { type GlassSelectOption } from "@/components/ui/GlassSelectField";
import { Form } from "@/components/ui/liqui/form";

interface PreferencesFormProps {
  currency: string;
  timezone: string;
  currencyChoices: GlassSelectOption[];
  timeZoneChoices: GlassSelectOption[];
}

const initialState = { ok: false, status: "idle", message: "" } as const;

export default function PreferencesForm({ currency, timezone, currencyChoices, timeZoneChoices }: PreferencesFormProps) {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState(currency);
  const [selectedTimezone, setSelectedTimezone] = useState(timezone);
  const [feedbackDismissed, setFeedbackDismissed] = useState(false);
  const [state, formAction, isPending] = useActionState(updatePreferencesAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <Form
      action={formAction}
      onSubmitCapture={() => setFeedbackDismissed(false)}
      className="mt-5 max-w-xl"
    >
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <GlassSelectField
          id="preferredCurrency"
          name="currency"
          label="Default currency"
          value={selectedCurrency}
          onChange={(value) => {
            setFeedbackDismissed(true);
            setSelectedCurrency(value);
          }}
          options={currencyChoices}
          search="Search currency"
          placeholder="Choose a currency"
        />
        <GlassSelectField
          id="preferredTimezone"
          name="timezone"
          label="Default time zone"
          value={selectedTimezone}
          onChange={(value) => {
            setFeedbackDismissed(true);
            setSelectedTimezone(value);
          }}
          options={timeZoneChoices}
          search="Search time zones"
          placeholder="Choose a time zone"
        />
      </div>
      <p className="text-sm leading-relaxed text-muted dark:text-muted-dark">
        Used for new challenges. Existing challenges keep their own currency and time zone.
      </p>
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
        {isPending ? "Saving..." : "Save defaults"}
      </Button>
    </Form>
  );
}

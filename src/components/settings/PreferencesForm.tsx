"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updatePreferencesAction } from "@/app/settings/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import SearchableSelect, { type SearchableOption } from "@/components/ui/SearchableSelect";

interface PreferencesFormProps {
  currency: string;
  timezone: string;
  currencyChoices: SearchableOption[];
  timeZoneChoices: SearchableOption[];
}

const initialState = { ok: false, status: "idle", message: "" } as const;

export default function PreferencesForm({ currency, timezone, currencyChoices, timeZoneChoices }: PreferencesFormProps) {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState(currency);
  const [selectedTimezone, setSelectedTimezone] = useState(timezone);
  const [state, formAction, isPending] = useActionState(updatePreferencesAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="mt-5 max-w-xl space-y-4">
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <SearchableSelect
          id="preferredCurrency"
          name="currency"
          label="Default currency"
          value={selectedCurrency}
          onChange={setSelectedCurrency}
          options={currencyChoices}
        />
        <SearchableSelect
          id="preferredTimezone"
          name="timezone"
          label="Default time zone"
          value={selectedTimezone}
          onChange={setSelectedTimezone}
          options={timeZoneChoices}
        />
      </div>
      <p className="text-sm leading-relaxed text-muted dark:text-muted-dark">
        Used for new challenges. Existing challenges keep their own currency and time zone.
      </p>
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
          {isPending ? "Saving..." : "Save defaults"}
        </button>
      </GlassPill>
    </form>
  );
}

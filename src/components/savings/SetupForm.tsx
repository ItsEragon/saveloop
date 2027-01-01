"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createChallengeAction } from "@/app/actions";
import { CHALLENGE_TEMPLATES, getChallengeTemplate } from "@/config/challenges";
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  localeForCurrency,
} from "@/lib/savings/currency";
import { totalTargetMinor } from "@/lib/savings/calculations";
import {
  resolveStartDate,
  localDateInTimeZone,
  endDateForSlots,
  formatSavedDate,
} from "@/lib/savings/dates";
import type { ActionState } from "@/lib/types";
import type { ChallengeTemplateKey } from "@/config/challenges";
import GlassDateReelField from "@/components/ui/GlassDateReelField";
import GlassSelectField from "@/components/ui/GlassSelectField";
import { GlassActionButton } from "@/components/liquid-glass/glass-action-button";
import { Form } from "@/components/ui/liqui/form";
import { Fieldset, FieldsetLegend } from "@/components/ui/liqui/fieldset";
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/liqui/field";

const initialState: ActionState = { ok: false, status: "idle", fieldErrors: {}, message: "", values: {} };

const currencyChoices = SUPPORTED_CURRENCIES.map((option) => ({
  value: option.code,
  label: `${option.code} (${formatMoney(100, option.code)})`,
}));

interface SetupDefaults {
  name: string;
  templateKey: string;
  currency: string;
  timezone: string;
  startDate: string;
  today: string;
}

interface TimeZoneChoice {
  value: string;
  label: string;
  keywords?: string;
}

export default function SetupForm({ defaults, timeZoneChoices, mode = "initial" }: { defaults: SetupDefaults; timeZoneChoices: TimeZoneChoice[]; mode?: "initial" | "new" }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(defaults.name);
  const [templateKey, setTemplateKey] = useState(defaults.templateKey);
  const [currency, setCurrency] = useState(defaults.currency);
  const [timezone, setTimezone] = useState(defaults.timezone);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [state, setState] = useState<ActionState>(initialState);
  const [clearedErrors, setClearedErrors] = useState<ReadonlySet<string>>(new Set());
  const errors: Record<string, string> = Object.fromEntries(
    Object.entries(state?.fieldErrors ?? {}).filter(([key]) => !clearedErrors.has(key)),
  );
  function clearError(key: string) {
    setClearedErrors((current) => {
      if (current.has(key)) return current;
      const next = new Set(current);
      next.add(key);
      return next;
    });
  }
  const template = getChallengeTemplate(templateKey);
  const targetMinor = template ? totalTargetMinor(100, 100, template.slots) : null;
  const endDate = template ? endDateForSlots(startDate, template.slots) : null;
  const locale = localeForCurrency(currency);
  const [today, setToday] = useState(defaults.today);
  const followsTodayRef = useRef(true);
  const nameTouchedRef = useRef(false);

  useEffect(() => {
    function syncToday() {
      const nextToday = localDateInTimeZone(timezone);
      if (nextToday === today) return;
      setToday(nextToday);
      setStartDate((current) =>
        resolveStartDate(current, nextToday, followsTodayRef.current),
      );
    }
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") syncToday();
    }
    const intervalId = window.setInterval(syncToday, 30000);
    window.addEventListener("focus", syncToday);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", syncToday);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [timezone, today]);

  function handleTimezoneChange(nextTimezone: string) {
    clearError("timezone");
    setTimezone(nextTimezone);
    const nextToday = localDateInTimeZone(nextTimezone);
    if (nextToday !== today) {
      setToday(nextToday);
      setStartDate((current) =>
        resolveStartDate(current, nextToday, followsTodayRef.current),
      );
    }
  }

  function handleStartDateChange(nextDate: string) {
    followsTodayRef.current = false;
    clearError("startDate");
    setStartDate(nextDate);
  }

  function handleTemplateChange(nextKey: string) {
    clearError("templateKey");
    clearError("name");
    const next = getChallengeTemplate(nextKey);
    if (!next) return;
    const previous = getChallengeTemplate(templateKey);
    if (!nameTouchedRef.current || name === previous?.defaultName) {
      nameTouchedRef.current = false;
      setName(next.defaultName);
    }
    setTemplateKey(nextKey);
  }

  async function handleCreate() {
    const form = formRef.current;
    if (!form) throw new Error("Form is not ready. Try again.");
    const result = await createChallengeAction(new FormData(form));
    setState(result);
    if (!result.ok) throw new Error(result.message || "Could not create the challenge. Try again.");
    return result;
  }

  const destination = mode === "new" ? "/challenges" : "/";

  return (
    <Form
      ref={formRef}
      errors={errors}
      noValidate
      onSubmit={(event) => event.preventDefault()}
      onSubmitCapture={() => setClearedErrors(new Set())}
      className="mt-7 gap-5 text-left"
    >
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="templateKey" value={templateKey} />

      <Field name="templateKey" invalid={Boolean(errors.templateKey)}>
      <Fieldset aria-describedby={errors.templateKey ? "templateKey-error" : undefined}>
        <FieldsetLegend>Duration</FieldsetLegend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CHALLENGE_TEMPLATES.map((option) => {
            const selected = option.key === templateKey;
            return (
              <label
                key={option.key}
                className={`touch-target relative flex h-11 cursor-pointer items-center justify-center rounded-pill border px-3 text-center text-[13px] font-medium leading-4 transition duration-150 ease-[var(--ease-ios)] has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-jade dark:has-[:focus-visible]:outline-mint ${
                  selected
                    ? "border-jade bg-jade/10 text-jade dark:border-mint dark:bg-mint/10 dark:text-mint"
                    : "border-deep-teal/15 bg-white hover:border-jade dark:border-white/15 dark:bg-white/5 dark:hover:border-mint"
                }`}
              >
                <input
                  type="radio"
                  name="templateChoice"
                  value={option.key}
                  checked={selected}
                  onChange={() => handleTemplateChange(option.key)}
                  className="sr-only"
                />
                <span className="text-sm font-medium">{option.shortLabel}</span>
              </label>
            );
          })}
        </div>
        {errors.templateKey ? (
          <FieldError id="templateKey-error" match>{errors.templateKey}</FieldError>
        ) : null}
      </Fieldset>
      </Field>

      <Field name="name" invalid={Boolean(errors.name)}>
        <FieldLabel htmlFor="name">Name</FieldLabel>
        <FieldControl
          id="name"
          name="name"
          value={name}
          placeholder="e.g. 30-Day Savings"
          onChange={(event) => {
            nameTouchedRef.current = true;
            clearError("name");
            setName(event.target.value);
          }}
          maxLength={80}
          autoComplete="off"
          className="text-base leading-6 sm:text-[13px] sm:leading-[18px]"
        />
        {errors.name ? <FieldError match>{errors.name}</FieldError> : null}
      </Field>

      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        <GlassSelectField
          id="currency"
          name="currency"
          label="Currency"
          value={currency}
          onChange={(value) => {
            clearError("currency");
            setCurrency(value);
          }}
          options={currencyChoices}
          error={errors.currency}
          search="Search currency"
          placeholder="Choose a currency"
        />
        <GlassSelectField
          id="timezone"
          name="timezone"
          label="Time zone"
          value={timezone}
          onChange={handleTimezoneChange}
          options={timeZoneChoices}
          error={errors.timezone}
          search="Search time zones"
          placeholder="Choose a time zone"
        />
      </div>

      <GlassDateReelField
        id="startDate"
        name="startDate"
        label="Start date"
        value={startDate}
        minDate={today}
        locale={locale}
        onChange={handleStartDateChange}
        error={errors.startDate}
      />

      <div className="rounded-inset border border-deep-teal/10 bg-deep-teal/[0.045] p-4 dark:border-white/10 dark:bg-white/[0.055]">
        <p className="text-sm font-medium text-muted dark:text-muted-dark">Preview</p>
        {template ? (
          <>
            <p className="mt-1 text-2xl font-medium tracking-tight tabular-nums">{formatMoney(targetMinor, currency)}</p>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              {template.slots} slots from {formatMoney(100, currency)} to {formatMoney(template.slots * 100, currency)}. Save in any order.
            </p>
            {endDate ? (
              <p className="mt-1 text-sm opacity-75">
                Runs {formatSavedDate(startDate, locale)} to {formatSavedDate(endDate, locale)}.
              </p>
            ) : null}
          </>
        ) : (
          <p className="mt-1 text-sm leading-relaxed opacity-75">
            Choose a duration to see the target and saving dates.
          </p>
        )}
      </div>

      {(state?.status === "error" || state?.status === "blocked") && state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}

      <GlassActionButton
        type="submit"
        size="lg"
        material="tinted"
        className="w-full bg-jade text-white dark:bg-mint dark:text-deep-teal"
        pendingLabel="Creating challenge..."
        successLabel="Challenge created"
        onAction={handleCreate}
        sweep={{
          change: () => router.push(destination),
          from: "center",
          colors: ["#0b5f4c", "#008765", "#42e5af", "#d9f7ec"],
        }}
      >
        Create challenge
      </GlassActionButton>
    </Form>
  );
}

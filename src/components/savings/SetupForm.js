"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createChallengeAction } from "@/app/actions";
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  localeForCurrency,
} from "@/lib/savings/currency";
import { totalTargetMinor } from "@/lib/savings/calculations";
import {
  resolveStartDate,
  localDateInTimeZone,
  endDateForStart,
  formatSavedDate,
} from "@/lib/savings/dates";
import { TextField } from "@/components/ui/fields";
import DatePicker from "@/components/ui/DatePicker";
import SearchableSelect from "@/components/ui/SearchableSelect";

const initialState = { ok: false, status: "idle", fieldErrors: {}, message: "", values: {} };

const currencyChoices = SUPPORTED_CURRENCIES.map((option) => ({
  value: option.code,
  label: `${option.code} (${formatMoney(100, option.code)})`,
}));

export default function SetupForm({ defaults, timeZoneChoices }) {
  const [name, setName] = useState(defaults.name);
  const [currency, setCurrency] = useState(defaults.currency);
  const [timezone, setTimezone] = useState(defaults.timezone);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [state, formAction, isPending] = useActionState(createChallengeAction, initialState);
  const errors = state?.fieldErrors ?? {};
  const targetMinor = totalTargetMinor(100, 100, 365);
  const endDate = endDateForStart(startDate);
  const locale = localeForCurrency(currency);
  const [today, setToday] = useState(defaults.today);
  const followsTodayRef = useRef(true);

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

  function handleTimezoneChange(nextTimezone) {
    setTimezone(nextTimezone);
    const nextToday = localDateInTimeZone(nextTimezone);
    if (nextToday !== today) {
      setToday(nextToday);
      setStartDate((current) =>
        resolveStartDate(current, nextToday, followsTodayRef.current),
      );
    }
  }

  function handleStartDateChange(nextDate) {
    followsTodayRef.current = false;
    setStartDate(nextDate);
  }

  return (
    <form action={formAction} noValidate className="mt-7 space-y-5 text-left">
      <TextField
        id="name"
        name="name"
        label="Challenge name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={80}
        autoComplete="off"
        error={errors.name}
      />

      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        <SearchableSelect
          id="currency"
          name="currency"
          label="Currency"
          value={currency}
          onChange={setCurrency}
          options={currencyChoices}
          error={errors.currency}
        />
        <DatePicker
          id="startDate"
          name="startDate"
          label="Start date"
          value={startDate}
          minDate={today}
          locale={locale}
          onChange={handleStartDateChange}
          error={errors.startDate}
        />
      </div>

      <SearchableSelect
        id="timezone"
        name="timezone"
        label="Time zone"
        value={timezone}
        onChange={handleTimezoneChange}
        options={timeZoneChoices}
        error={errors.timezone}
        hint="Search by city, region or GMT offset. Used for saving dates and reports."
      />

      <div className="rounded-inset bg-jade/5 p-4 dark:bg-white/5">
        <p className="text-sm font-semibold text-jade dark:text-mint">Challenge preview</p>
        <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{formatMoney(targetMinor, currency)}</p>
        <p className="mt-1 text-sm leading-relaxed opacity-75">
          365 slots from {formatMoney(100, currency)} to {formatMoney(36500, currency)}. Save in any order.
        </p>
        {endDate ? (
          <p className="mt-1 text-sm opacity-75">
            Runs {formatSavedDate(startDate, locale)} to {formatSavedDate(endDate, locale)}.
          </p>
        ) : null}
      </div>

      {state?.status === "error" && state.message ? (
        <p role="alert" className="rounded-inset bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="flex min-h-13 w-full cursor-pointer items-center justify-center rounded-pill bg-jade px-5 font-semibold text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
      >
        {isPending ? "Creating challenge..." : "Create challenge"}
      </button>
    </form>
  );
}

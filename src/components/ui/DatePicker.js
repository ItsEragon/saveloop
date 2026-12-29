"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addMonthsToMonthKey,
  buildMonthGrid,
  formatFullDate,
  formatMonthLabel,
  monthKeyForDate,
  shiftDateByMonths,
} from "@/lib/savings/calendar";
import { addDaysToDateString, formatSavedDate } from "@/lib/savings/dates";
import { describedBy, fieldErrorClass } from "./fields";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const triggerClass =
  "flex min-h-12 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-deep-teal/15 bg-white px-4 text-left text-base text-deep-teal shadow-sm outline-none transition focus:border-jade focus:ring-3 focus:ring-jade/20 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-mint dark:focus:ring-mint/20";

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-deep-teal/60 dark:text-white/60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="2" y="3" width="12" height="11" rx="2.5" />
      <path d="M2 6.5h12M5.5 1.8v2.4M10.5 1.8v2.4" strokeLinecap="round" />
    </svg>
  );
}

function NavChevron({ direction }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        d={direction === "previous" ? "m9.5 3.5-4.5 4.5 4.5 4.5" : "m6.5 3.5 4.5 4.5-4.5 4.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DatePicker({
  id,
  name,
  label,
  value,
  minDate,
  onChange,
  locale = "en-IN",
  error,
  hint,
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => monthKeyForDate(value) ?? monthKeyForDate(minDate));
  const [focusDate, setFocusDate] = useState(value ?? minDate);
  const [focusRequest, setFocusRequest] = useState(0);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const focusDateRef = useRef(focusDate);

  const cells = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const minMonth = monthKeyForDate(minDate);
  const canGoPrevious = Boolean(viewMonth && minMonth && viewMonth > minMonth);
  const canGoNext = Boolean(addMonthsToMonthKey(viewMonth, 1));

  function setFocus(date, focusNow) {
    focusDateRef.current = date;
    setFocusDate(date);
    if (focusNow) setFocusRequest((count) => count + 1);
  }

  function openCalendar() {
    const initial = value && value >= minDate ? value : minDate;
    setViewMonth(monthKeyForDate(initial));
    setFocus(initial, true);
    setOpen(true);
  }

  function closeCalendar(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function focusDay(date) {
    if (!date || date < minDate) return;
    setViewMonth(monthKeyForDate(date));
    setFocus(date, true);
  }

  function changeMonth(delta) {
    const nextMonth = addMonthsToMonthKey(viewMonth, delta);
    if (!nextMonth || nextMonth < minMonth) return;
    setViewMonth(nextMonth);
    const firstSelectableDay = buildMonthGrid(nextMonth).find(
      (cell) => cell.inMonth && cell.date >= minDate,
    )?.date;
    if (firstSelectableDay) setFocus(firstSelectableDay, false);
  }

  function chooseDate(date) {
    if (date < minDate) return;
    onChange(date);
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function handleDayKeyDown(event, date) {
    let next = null;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (event.key === "ArrowLeft") next = addDaysToDateString(date, -1);
    else if (event.key === "ArrowRight") next = addDaysToDateString(date, 1);
    else if (event.key === "ArrowUp") next = addDaysToDateString(date, -7);
    else if (event.key === "ArrowDown") next = addDaysToDateString(date, 7);
    else if (event.key === "Home") next = addDaysToDateString(date, -weekday);
    else if (event.key === "End") next = addDaysToDateString(date, 6 - weekday);
    else if (event.key === "PageUp") next = shiftDateByMonths(date, event.shiftKey ? -12 : -1);
    else if (event.key === "PageDown") next = shiftDateByMonths(date, event.shiftKey ? 12 : 1);
    if (!next) return;
    event.preventDefault();
    focusDay(next);
  }

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || focusRequest === 0) return;
    panelRef.current?.querySelector(`[data-date="${focusDateRef.current}"]`)?.focus();
  }, [open, focusRequest]);

  return (
    <div ref={containerRef} className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <div className="relative mt-1.5">
        <input type="hidden" name={name} value={value} />
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${id}-calendar`}
          aria-describedby={describedBy(id, error, hint)}
          onClick={() => (open ? closeCalendar() : openCalendar())}
          className={`${triggerClass} ${error ? fieldErrorClass : ""}`}
        >
          <span className="truncate">{formatSavedDate(value, locale)}</span>
          <CalendarIcon />
        </button>

        {open ? (
          <div
            ref={panelRef}
            id={`${id}-calendar`}
            role="dialog"
            aria-label={`Choose ${label.toLowerCase()}`}
            className="absolute top-full left-1/2 z-40 mt-2 w-[19rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-deep-teal/10 bg-white p-2.5 shadow-xl dark:border-white/15 dark:bg-deep-teal"
          >
            <div className="flex items-center justify-between px-1 pb-2">
              <button
                type="button"
                aria-label="Previous month"
                disabled={!canGoPrevious}
                onClick={() => changeMonth(-1)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-deep-teal/70 transition-colors hover:bg-jade/10 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-jade disabled:cursor-not-allowed disabled:opacity-25 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-mint dark:focus-visible:outline-mint"
              >
                <NavChevron direction="previous" />
              </button>
              <p aria-live="polite" className="text-sm font-semibold">
                {formatMonthLabel(viewMonth, locale)}
              </p>
              <button
                type="button"
                aria-label="Next month"
                disabled={!canGoNext}
                onClick={() => changeMonth(1)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-deep-teal/70 transition-colors hover:bg-jade/10 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-jade disabled:cursor-not-allowed disabled:opacity-25 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-mint dark:focus-visible:outline-mint"
              >
                <NavChevron direction="next" />
              </button>
            </div>

            <div
              aria-hidden="true"
              className="grid grid-cols-7 gap-0.5 px-0.5 pb-1 text-center text-[11px] font-semibold tracking-wide uppercase opacity-55"
            >
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1">{day}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell) => {
                const disabled = cell.date < minDate;
                const selected = cell.date === value;
                const isMinDate = cell.date === minDate;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    data-date={cell.date}
                    disabled={disabled}
                    aria-label={formatFullDate(cell.date, locale)}
                    aria-pressed={selected}
                    tabIndex={cell.date === focusDate ? 0 : -1}
                    onClick={() => chooseDate(cell.date)}
                    onKeyDown={(event) => handleDayKeyDown(event, cell.date)}
                    className={`flex size-9 items-center justify-center rounded-full text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-jade disabled:cursor-not-allowed disabled:opacity-25 dark:focus-visible:ring-mint ${
                      selected
                        ? "bg-jade text-white shadow-sm dark:bg-mint dark:text-deep-teal"
                        : `hover:bg-jade/10 dark:hover:bg-white/10 ${
                            cell.inMonth
                              ? "text-deep-teal dark:text-white"
                              : "text-deep-teal/45 dark:text-white/45"
                          } ${isMinDate ? "ring-1 ring-jade/40 ring-inset dark:ring-mint/40" : ""}`
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm opacity-70">{hint}</p>
      ) : null}
    </div>
  );
}

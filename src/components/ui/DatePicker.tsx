"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, TouchEvent } from "react";
import type { CalendarCell } from "@/lib/savings/calendar";
import {
  addMonthsToMonthKey,
  buildMonthGrid,
  formatFullDate,
  formatMonthLabel,
  monthKeyForDate,
  shiftDateByMonths,
} from "@/lib/savings/calendar";
import { addDaysToDateString, formatSavedDate } from "@/lib/savings/dates";
import { radii } from "@/config/radius";
import { LiquiGlass } from "@liqui-design/glass";
import { cn } from "@/lib/utils";
import AnchoredPopover from "./AnchoredPopover";
import GlassSurface from "./GlassSurface";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/liqui/field";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const CONTROL_GLASS = { radius: radii.inset, blur: 1, refraction: 60, bezel: 12 };

const triggerClass =
  "flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 bg-transparent py-[10px] text-left text-base leading-6 text-[var(--lq-text)] outline-none sm:py-[13px] sm:text-[13px] sm:leading-[18px]";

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

interface DatePickerProps {
  id: string;
  name: string;
  label: string;
  value: string;
  minDate: string;
  onChange: (value: string) => void;
  locale?: string;
  error?: string;
  hint?: string;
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
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [viewMonth, setViewMonth] = useState<string | null>(() => monthKeyForDate(value) ?? monthKeyForDate(minDate));
  const [monthDirection, setMonthDirection] = useState<"next" | "prev" | null>(null);
  const [focusDate, setFocusDate] = useState(value || minDate);
  const [focusRequest, setFocusRequest] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const focusDateRef = useRef(focusDate);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const minMonth = monthKeyForDate(minDate);
  const visibleMonth: string | null = viewMonth && minMonth && viewMonth < minMonth ? minMonth : viewMonth;
  const visibleFocusDate = focusDate < minDate ? minDate : focusDate;
  const cells = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth]);
  const canGoPrevious = Boolean(visibleMonth && minMonth && visibleMonth > minMonth);
  const canGoNext = Boolean(addMonthsToMonthKey(visibleMonth, 1));

  function setFocus(date: string, focusNow: boolean) {
    focusDateRef.current = date;
    setFocusDate(date);
    if (focusNow) setFocusRequest((count) => count + 1);
  }

  function openCalendar() {
    window.clearTimeout(closeTimerRef.current ?? undefined);
    setClosing(false);
    const initial = value && value >= minDate ? value : minDate;
    setMonthDirection(null);
    setViewMonth(monthKeyForDate(initial));
    setFocus(initial, true);
    setOpen(true);
  }

  function moveToMonth(nextMonth: string | null) {
    if (!nextMonth || !visibleMonth || nextMonth === visibleMonth) return;
    setMonthDirection(nextMonth > visibleMonth ? "next" : "prev");
    setViewMonth(nextMonth);
  }

  const closeCalendar = useCallback((restoreFocus = false) => {
    if (!open || closing) return;
    window.clearTimeout(closeTimerRef.current ?? undefined);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      if (restoreFocus) triggerRef.current?.focus();
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (restoreFocus) triggerRef.current?.focus();
    }, 150);
  }, [open, closing]);

  function focusDay(date) {
    if (!date || date < minDate) return;
    moveToMonth(monthKeyForDate(date));
    setFocus(date, true);
  }

  function changeMonth(delta: number) {
    const nextMonth = visibleMonth ? addMonthsToMonthKey(visibleMonth, delta) : null;
    if (!nextMonth || !minMonth || nextMonth < minMonth) return;
    moveToMonth(nextMonth);
    const firstSelectableDay = buildMonthGrid(nextMonth).find(
      (cell) => cell.inMonth && cell.date >= minDate,
    )?.date;
    if (firstSelectableDay) setFocus(firstSelectableDay, false);
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    suppressClickRef.current = false;
    const touch = event.touches[0];
    touchStartRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 400);
      changeMonth(dx < 0 ? 1 : -1);
    }
  }

  function chooseDate(date: string) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (date < minDate) return;
    onChange(date);
    closeCalendar(true);
  }

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    let next: string | null = null;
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

  useEffect(() => () => window.clearTimeout(closeTimerRef.current ?? undefined), []);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (
        target instanceof Node
        && !containerRef.current?.contains(target)
        && !panelRef.current?.contains(target)
      ) {
        closeCalendar();
      }
    }
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCalendar(true);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeCalendar]);

  useEffect(() => {
    if (!open || focusRequest === 0) return;
    const target = panelRef.current?.querySelector<HTMLElement>(`[data-date="${focusDateRef.current}"]`);
    target?.focus();
  }, [open, focusRequest]);

  return (
    <Field invalid={Boolean(error)} className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div ref={containerRef} className="relative min-w-0">
        <input type="hidden" name={name} value={value} />
        <LiquiGlass
          {...CONTROL_GLASS}
          className={cn(
            "w-full transition-shadow duration-150",
            "has-[button:focus-visible]:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--lq-accent)_50%,transparent)]",
            error && "shadow-[0_0_0_2px_color-mix(in_srgb,var(--lq-danger)_55%,transparent)]",
          )}
          contentClassName="flex w-full items-center gap-2 px-3"
        >
          <button
            ref={triggerRef}
            id={id}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open && !closing}
            aria-controls={`${id}-calendar`}
            aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            onClick={() => (open && !closing ? closeCalendar() : openCalendar())}
            className={triggerClass}
          >
            <span className="truncate">{formatSavedDate(value, locale)}</span>
            <CalendarIcon />
          </button>
        </LiquiGlass>

        {open ? (
          <AnchoredPopover anchorRef={triggerRef} align="center" matchWidth={false} width={336} offset={8}>
            <div
              data-open={closing ? "false" : "true"}
              className="popover-panel w-full origin-top"
            >
              <GlassSurface
                radius={radii.inset}
                blur={1}
                refraction={110}
                bezel={24}
                frost={0.62}
                elevated
                className="w-full"
                contentClassName="p-2.5"
              >
                <div
                  ref={panelRef}
                  id={`${id}-calendar`}
                  role="dialog"
                  aria-label={`Choose ${label.toLowerCase()}`}
                >
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <button
                type="button"
                aria-label="Previous month"
                disabled={!canGoPrevious}
                onClick={() => changeMonth(-1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-compact text-deep-teal/70 transition duration-150 ease-[var(--ease-ios)] hover:bg-jade/10 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-jade motion-safe:active:scale-90 disabled:cursor-not-allowed disabled:opacity-25 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-mint dark:focus-visible:outline-mint"
              >
                <NavChevron direction="previous" />
              </button>
              <p aria-live="polite" className="whitespace-nowrap text-sm font-semibold">
                {formatMonthLabel(visibleMonth, locale)}
              </p>
              <button
                type="button"
                aria-label="Next month"
                disabled={!canGoNext}
                onClick={() => changeMonth(1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-compact text-deep-teal/70 transition duration-150 ease-[var(--ease-ios)] hover:bg-jade/10 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-jade motion-safe:active:scale-90 disabled:cursor-not-allowed disabled:opacity-25 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-mint dark:focus-visible:outline-mint"
              >
                <NavChevron direction="next" />
              </button>
            </div>

            <div
              aria-hidden="true"
              className="grid grid-cols-7 gap-1 px-1 pb-1.5 text-center text-[11px] font-semibold opacity-55"
            >
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1">{day}</span>
              ))}
            </div>

            <div
              key={visibleMonth}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`grid grid-cols-7 gap-1 ${
                monthDirection === "next"
                  ? "calendar-slide-next"
                  : monthDirection === "prev"
                    ? "calendar-slide-prev"
                    : ""
              }`}
            >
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
                    tabIndex={cell.date === visibleFocusDate ? 0 : -1}
                    onClick={() => chooseDate(cell.date)}
                    onKeyDown={(event) => handleDayKeyDown(event, cell.date)}
                    className={`flex h-11 w-full min-w-0 items-center justify-center rounded-pill text-sm font-medium outline-none transition duration-150 ease-[var(--ease-ios)] focus-visible:ring-2 focus-visible:ring-jade motion-safe:active:scale-90 disabled:cursor-not-allowed disabled:opacity-25 dark:focus-visible:ring-mint ${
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
              </GlassSurface>
            </div>
          </AnchoredPopover>
        ) : null}
      </div>

      {error ? (
        <FieldError id={`${id}-error`} match>{error}</FieldError>
      ) : hint ? (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

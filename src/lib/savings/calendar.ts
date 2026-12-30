import { isValidDateString } from "./dates";

const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

export interface CalendarCell {
  date: string;
  day: number;
  inMonth: boolean;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

function toDateString(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function monthKeyForDate(dateString: string | null | undefined): string | null {
  return typeof dateString === "string" && isValidDateString(dateString) ? dateString.slice(0, 7) : null;
}

export function addMonthsToMonthKey(monthKey: string | null | undefined, delta: number): string | null {
  const match = MONTH_KEY_PATTERN.exec(monthKey ?? "");
  if (!match || !Number.isInteger(delta)) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return null;
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  if (nextYear < 1000 || nextYear > 9999) return null;
  return `${pad(nextYear, 4)}-${pad(nextMonth)}`;
}

export function buildMonthGrid(monthKey: string | null | undefined): CalendarCell[] {
  const match = MONTH_KEY_PATTERN.exec(monthKey ?? "");
  if (!match) return [];
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return [];
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = first.getUTCDay();
  const cells: CalendarCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(Date.UTC(year, month - 1, 1 - startWeekday + index));
    cells.push({
      date: toDateString(date),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month - 1,
    });
  }
  return cells;
}

export function shiftDateByMonths(dateString: string, delta: number): string | null {
  if (!isValidDateString(dateString) || !Number.isInteger(delta)) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  if (nextYear < 1000 || nextYear > 9999) return null;
  const lastDay = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  return `${pad(nextYear, 4)}-${pad(nextMonth)}-${pad(Math.min(day, lastDay))}`;
}

export function formatMonthLabel(monthKey: string | null | undefined, locale = "en-US"): string {
  const match = MONTH_KEY_PATTERN.exec(monthKey ?? "");
  if (!match) return monthKey ?? "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return monthKey ?? "";
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatFullDate(dateString: string, locale = "en-US"): string {
  if (!isValidDateString(dateString)) return dateString;
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

import { isValidDateString } from "./dates.js";

const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

function pad(value, length = 2) {
  return String(value).padStart(length, "0");
}

function toDateString(date) {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function monthKeyForDate(dateString) {
  return isValidDateString(dateString) ? dateString.slice(0, 7) : null;
}

export function addMonthsToMonthKey(monthKey, delta) {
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

export function buildMonthGrid(monthKey) {
  const match = MONTH_KEY_PATTERN.exec(monthKey ?? "");
  if (!match) return [];
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return [];
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = first.getUTCDay();
  const cells = [];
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

export function shiftDateByMonths(dateString, delta) {
  if (!isValidDateString(dateString) || !Number.isInteger(delta)) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  if (nextYear < 1000 || nextYear > 9999) return null;
  const lastDay = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  return `${pad(nextYear, 4)}-${pad(nextMonth)}-${pad(Math.min(day, lastDay))}`;
}

export function formatMonthLabel(monthKey, locale = "en-US") {
  const match = MONTH_KEY_PATTERN.exec(monthKey ?? "");
  if (!match) return monthKey ?? "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return monthKey;
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatFullDate(dateString, locale = "en-US") {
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

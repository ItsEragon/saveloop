const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || year > 9999) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function formatUtcDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateString: string | null | undefined, days: number): string | null {
  if (typeof dateString !== "string" || !isValidDateString(dateString) || !Number.isInteger(days)) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  return formatUtcDate(new Date(Date.UTC(year, month - 1, day + days)));
}

export function endDateForSlots(startDate: string, slotCount: number): string | null {
  if (!Number.isInteger(slotCount) || slotCount < 1) return null;
  return addDaysToDateString(startDate, slotCount - 1);
}

export function endDateForStart(startDate: string): string | null {
  return addDaysToDateString(startDate, 364);
}

export function resolveStartDate(currentStartDate: string, today: string, followsToday: boolean): string {
  if (followsToday || currentStartDate < today) return today;
  return currentStartDate;
}

export function localDateInTimeZone(timeZone: string, date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatSavedDate(dateString: string, locale = "en-IN"): string {
  if (!isValidDateString(dateString)) return dateString;
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

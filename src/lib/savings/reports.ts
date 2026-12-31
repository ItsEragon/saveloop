import { addDaysToDateString, formatSavedDate, isValidDateString } from "./dates";
import { formatFullDate, formatMonthLabel, shiftDateByMonths } from "./calendar";
import { totalTargetMinor } from "./calculations";

const DAY_MS = 86400000;

export type ReportPeriod = "day" | "week" | "month" | "quarter" | "year";
export type ChartRange = "7d" | "15d" | "1m" | "3m" | "6m" | "all";

export interface ReportPeriodOption {
  readonly value: ReportPeriod;
  readonly label: string;
}

export interface ChartRangeOption {
  readonly value: ChartRange;
  readonly label: string;
  readonly title: string;
  readonly days?: number;
  readonly months?: number;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface ReportEntry {
  saved_on: string;
  amount_minor: number;
  slot_number?: number;
  created_at?: string | null;
}

export interface ReportChallenge {
  start_date: string;
  end_date: string;
  minimum_amount_minor: number;
  increment_minor: number;
  slot_count: number;
  currency?: string;
  currency_exponent?: number;
}

export interface ReportPeriodSummary {
  period: ReportPeriod;
  anchor: string;
  periodStart: string;
  periodEnd: string;
  coveredStart: string;
  coveredEnd: string;
  elapsedDays: number;
  totalMinor: number;
  entryCount: number;
  uniqueSavingDays: number;
  averagePerElapsedDayMinor: number | null;
  averagePerSavingDayMinor: number | null;
}

export interface PaceSummary {
  targetMinor: number;
  totalSavedMinor: number;
  totalDays: number;
  elapsedDays: number;
  paceTargetMinor: number;
  paceDeltaMinor: number;
  remainingMinor: number;
  remainingDays: number;
  requiredDailyMinor: number | null;
  upcoming: boolean;
  pastDue: boolean;
  asOfDate: string;
}

export interface ProgressPoint {
  date: string;
  dailyMinor: number;
  cumulativeMinor: number;
  paceMinor: number | null;
}

export interface ProgressSeries {
  range: ChartRange;
  label: string;
  isAll: boolean;
  start: string;
  end: string;
  points: ProgressPoint[];
  totalMinor: number;
  targetMinor: number;
  maxValueMinor: number;
}

export const REPORT_PERIODS: readonly ReportPeriodOption[] = Object.freeze([
  Object.freeze({ value: "day", label: "Day" }),
  Object.freeze({ value: "week", label: "Week" }),
  Object.freeze({ value: "month", label: "Month" }),
  Object.freeze({ value: "quarter", label: "Quarter" }),
  Object.freeze({ value: "year", label: "Year" }),
]);

export const CHART_RANGES: readonly ChartRangeOption[] = Object.freeze([
  Object.freeze({ value: "7d", label: "7D", title: "Last 7 days", days: 7 }),
  Object.freeze({ value: "15d", label: "15D", title: "Last 15 days", days: 15 }),
  Object.freeze({ value: "1m", label: "1M", title: "Last month", months: 1 }),
  Object.freeze({ value: "3m", label: "3M", title: "Last 3 months", months: 3 }),
  Object.freeze({ value: "6m", label: "6M", title: "Last 6 months", months: 6 }),
  Object.freeze({ value: "all", label: "All", title: "Full challenge" }),
]);

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function dateString(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

function dateToUtcMs(dateStringValue: string): number {
  const [year, month, day] = dateStringValue.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseReportPeriod(value: unknown): ReportPeriod {
  const match = REPORT_PERIODS.find((period) => period.value === value);
  return match?.value ?? "month";
}

export function parseChartRange(value: unknown): ChartRange {
  const match = CHART_RANGES.find((range) => range.value === value);
  return match?.value ?? "all";
}

export function chartRangeLabel(value: unknown): string {
  return CHART_RANGES.find((range) => range.value === parseChartRange(value))!.title;
}

export function daysBetweenDates(startDate: string, endDate: string): number | null {
  if (!isValidDateString(startDate) || !isValidDateString(endDate)) return null;
  return Math.round((dateToUtcMs(endDate) - dateToUtcMs(startDate)) / DAY_MS);
}

export function daysInclusive(startDate: string, endDate: string): number {
  const days = daysBetweenDates(startDate, endDate);
  return days === null ? 0 : days + 1;
}

export function clampDate(date: string, min: string, max: string): string {
  if (date < min) return min;
  if (date > max) return max;
  return date;
}

function defaultReportAnchor(challenge: ReportChallenge, today: string): string {
  return clampDate(today, challenge.start_date, challenge.end_date);
}

export function resolveReportAnchor({
  challenge,
  today,
  anchor,
}: {
  challenge: ReportChallenge;
  today: string;
  anchor?: unknown;
}): string {
  if (!isValidDateString(anchor)) return defaultReportAnchor(challenge, today);
  return clampDate(anchor, challenge.start_date, challenge.end_date);
}

export function startOfWeek(dateStringValue: string): string | null {
  if (!isValidDateString(dateStringValue)) return null;
  const weekday = new Date(dateToUtcMs(dateStringValue)).getUTCDay();
  return addDaysToDateString(dateStringValue, -((weekday + 6) % 7));
}

export function periodRange(period: ReportPeriod, anchor: string): DateRange | null {
  if (!isValidDateString(anchor)) return null;
  const year = Number(anchor.slice(0, 4));
  const month = Number(anchor.slice(5, 7));

  if (period === "day") return { start: anchor, end: anchor };
  if (period === "week") {
    const start = startOfWeek(anchor);
    const end = start ? addDaysToDateString(start, 6) : null;
    return start && end ? { start, end } : null;
  }
  if (period === "month") {
    return {
      start: dateString(year, month, 1),
      end: dateString(year, month, lastDayOfMonth(year, month)),
    };
  }
  if (period === "quarter") {
    const startMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const endMonth = startMonth + 2;
    return {
      start: dateString(year, startMonth, 1),
      end: dateString(year, endMonth, lastDayOfMonth(year, endMonth)),
    };
  }
  if (period === "year") {
    return { start: dateString(year, 1, 1), end: dateString(year, 12, 31) };
  }
  return null;
}

export function shiftPeriod(period: ReportPeriod, anchor: string, delta: number): string | null {
  if (!isValidDateString(anchor) || !Number.isInteger(delta)) return null;
  if (period === "day") return addDaysToDateString(anchor, delta);
  if (period === "week") {
    const start = startOfWeek(anchor);
    return start ? addDaysToDateString(start, delta * 7) : null;
  }
  if (period === "month") {
    return shiftDateByMonths(`${anchor.slice(0, 7)}-01`, delta);
  }
  if (period === "quarter") {
    const range = periodRange("quarter", anchor);
    return range ? shiftDateByMonths(range.start, delta * 3) : null;
  }
  if (period === "year") {
    const year = Number(anchor.slice(0, 4)) + delta;
    if (year < 1000 || year > 9999) return null;
    return dateString(year, 1, 1);
  }
  return null;
}

export function periodLabel(period: ReportPeriod, anchor: string, locale = "en-IN"): string {
  const range = periodRange(period, anchor);
  if (!range) return "";
  if (period === "day") return formatFullDate(anchor, locale);
  if (period === "week") {
    return `${formatSavedDate(range.start, locale)} – ${formatSavedDate(range.end, locale)}`;
  }
  if (period === "month") return formatMonthLabel(anchor.slice(0, 7), locale);
  if (period === "quarter") {
    const month = Number(anchor.slice(5, 7));
    return `Q${Math.floor((month - 1) / 3) + 1} ${anchor.slice(0, 4)}`;
  }
  return anchor.slice(0, 4);
}

export function periodNavigation({
  challenge,
  period,
  anchor,
}: {
  challenge: ReportChallenge;
  period: ReportPeriod;
  anchor: string;
}): { previous: string | null; next: string | null } {
  const previousAnchor = shiftPeriod(period, anchor, -1);
  const nextAnchor = shiftPeriod(period, anchor, 1);
  const overlaps = (candidate: string | null) => {
    if (!candidate) return false;
    const range = periodRange(period, candidate);
    return Boolean(range) && range!.end >= challenge.start_date && range!.start <= challenge.end_date;
  };
  return {
    previous: overlaps(previousAnchor) ? previousAnchor : null,
    next: overlaps(nextAnchor) ? nextAnchor : null,
  };
}

export function periodEntries<T extends ReportEntry>({
  challenge,
  entries,
  period,
  anchor,
}: {
  challenge: ReportChallenge;
  entries: readonly T[];
  period: ReportPeriod;
  anchor: string;
}): T[] {
  const range = periodRange(period, anchor);
  if (!range) return [];
  const start = range.start < challenge.start_date ? challenge.start_date : range.start;
  const end = range.end > challenge.end_date ? challenge.end_date : range.end;
  if (start > end) return [];
  return entries.filter((entry) => entry.saved_on >= start && entry.saved_on <= end);
}

export function summarizeReportPeriod({
  challenge,
  entries,
  period,
  anchor,
  today,
}: {
  challenge: ReportChallenge;
  entries: readonly ReportEntry[];
  period: ReportPeriod;
  anchor: string;
  today: string;
}): ReportPeriodSummary | null {
  const range = periodRange(period, anchor);
  if (!range) return null;
  const coveredStart = range.start < challenge.start_date ? challenge.start_date : range.start;
  const coveredEnd = range.end > challenge.end_date ? challenge.end_date : range.end;
  const covered = coveredStart <= coveredEnd;
  const filtered = covered
    ? entries.filter((entry) => entry.saved_on >= coveredStart && entry.saved_on <= coveredEnd)
    : [];

  const uniqueSavingDays = new Set(filtered.map((entry) => entry.saved_on)).size;
  const totalMinor = filtered.reduce((sum, entry) => sum + entry.amount_minor, 0);
  const elapsedEnd = coveredEnd < today ? coveredEnd : today;
  const elapsedDays = covered && elapsedEnd >= coveredStart
    ? daysInclusive(coveredStart, elapsedEnd)
    : 0;

  return {
    period,
    anchor,
    periodStart: range.start,
    periodEnd: range.end,
    coveredStart,
    coveredEnd,
    elapsedDays,
    totalMinor,
    entryCount: filtered.length,
    uniqueSavingDays,
    averagePerElapsedDayMinor: elapsedDays > 0 ? Math.round(totalMinor / elapsedDays) : null,
    averagePerSavingDayMinor: uniqueSavingDays > 0 ? Math.round(totalMinor / uniqueSavingDays) : null,
  };
}

export function summarizePace({
  challenge,
  entries,
  today,
}: {
  challenge: ReportChallenge;
  entries: readonly ReportEntry[];
  today: string;
}): PaceSummary {
  const targetMinor = totalTargetMinor(
    challenge.minimum_amount_minor,
    challenge.increment_minor,
    challenge.slot_count,
  );
  const totalSavedMinor = entries.reduce((sum, entry) => sum + entry.amount_minor, 0);
  const totalDays = daysInclusive(challenge.start_date, challenge.end_date);
  const elapsedDays = today < challenge.start_date
    ? 0
    : Math.min(totalDays, daysInclusive(challenge.start_date, today > challenge.end_date ? challenge.end_date : today));
  const paceTargetMinor = totalDays > 0
    ? Math.round((targetMinor * elapsedDays) / totalDays)
    : 0;
  const paceDeltaMinor = totalSavedMinor - paceTargetMinor;
  const remainingMinor = Math.max(0, targetMinor - totalSavedMinor);
  const remainingStart = today < challenge.start_date ? challenge.start_date : today;
  const remainingDays = today > challenge.end_date
    ? 0
    : Math.max(0, daysInclusive(remainingStart, challenge.end_date));
  const requiredDailyMinor = remainingMinor === 0
    ? 0
    : remainingDays > 0
      ? Math.ceil(remainingMinor / remainingDays)
      : null;

  return {
    targetMinor,
    totalSavedMinor,
    totalDays,
    elapsedDays,
    paceTargetMinor,
    paceDeltaMinor,
    remainingMinor,
    remainingDays,
    requiredDailyMinor,
    upcoming: today < challenge.start_date,
    pastDue: today > challenge.end_date,
    asOfDate: today < challenge.start_date
      ? challenge.start_date
      : today > challenge.end_date
        ? challenge.end_date
        : today,
  };
}

export function chartWindow({
  challenge,
  today,
  range,
}: {
  challenge: Pick<ReportChallenge, "start_date" | "end_date">;
  today: string;
  range?: unknown;
}): { start: string; end: string; range: ChartRange; label: string; isAll: boolean } {
  const key = parseChartRange(range);
  const info = CHART_RANGES.find((item) => item.value === key)!;
  const end = clampDate(today, challenge.start_date, challenge.end_date);
  let start: string | null = challenge.start_date;

  if (info.days) {
    start = addDaysToDateString(end, -(info.days - 1));
  } else if (info.months) {
    const dayAfterEnd = addDaysToDateString(end, 1);
    start = dayAfterEnd ? shiftDateByMonths(dayAfterEnd, -info.months) : null;
  }

  if (!start || start < challenge.start_date) start = challenge.start_date;
  if (start > end) start = end;
  return { start, end, range: key, label: info.title, isAll: key === "all" };
}

export function buildProgressSeries({
  challenge,
  entries,
  today,
  range = "all",
}: {
  challenge: ReportChallenge;
  entries: readonly ReportEntry[];
  today: string;
  range?: unknown;
}): ProgressSeries {
  const window = chartWindow({ challenge, today, range });
  const targetMinor = totalTargetMinor(
    challenge.minimum_amount_minor,
    challenge.increment_minor,
    challenge.slot_count,
  );
  const challengeDays = daysInclusive(challenge.start_date, challenge.end_date);
  const daily = new Map<string, number>();
  for (const entry of entries) {
    if (entry.saved_on < window.start || entry.saved_on > window.end) continue;
    daily.set(entry.saved_on, (daily.get(entry.saved_on) ?? 0) + entry.amount_minor);
  }

  const dayCount = daysInclusive(window.start, window.end);
  const points: ProgressPoint[] = [];
  let cumulativeMinor = 0;
  for (let index = 0; index < dayCount; index += 1) {
    const date = addDaysToDateString(window.start, index);
    if (!date) continue;
    const dailyMinor = daily.get(date) ?? 0;
    cumulativeMinor += dailyMinor;
    points.push({
      date,
      dailyMinor,
      cumulativeMinor,
      paceMinor: window.isAll && challengeDays > 0
        ? Math.round((targetMinor * daysInclusive(challenge.start_date, date)) / challengeDays)
        : null,
    });
  }

  return {
    range: window.range,
    label: window.label,
    isAll: window.isAll,
    start: window.start,
    end: window.end,
    points,
    totalMinor: cumulativeMinor,
    targetMinor,
    maxValueMinor: window.isAll ? Math.max(targetMinor, cumulativeMinor) : cumulativeMinor,
  };
}

function minorToDecimal(amountMinor: number, exponent: number): string {
  const digits = Number.isInteger(exponent) && exponent > 0 ? Math.min(exponent, 4) : 0;
  if (digits === 0) return String(amountMinor);
  const factor = 10 ** digits;
  const whole = Math.trunc(amountMinor / factor);
  const fraction = String(Math.abs(amountMinor % factor)).padStart(digits, "0");
  return `${whole}.${fraction}`;
}

function csvField(value: unknown): string {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildPeriodCsv({
  challenge,
  entries,
  period,
  anchor,
}: {
  challenge: ReportChallenge;
  entries: readonly ReportEntry[];
  period: ReportPeriod;
  anchor: string;
}): string {
  const rows = periodEntries({ challenge, entries, period, anchor })
    .slice()
    .sort((a, b) =>
      a.saved_on.localeCompare(b.saved_on)
      || String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
      || (a.slot_number ?? 0) - (b.slot_number ?? 0));

  const lines = [
    "saved_on,slot_number,amount,currency,recorded_at",
    ...rows.map((entry) => [
      entry.saved_on,
      entry.slot_number,
      minorToDecimal(entry.amount_minor, challenge.currency_exponent ?? 2),
      challenge.currency,
      entry.created_at ?? "",
    ].map(csvField).join(",")),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

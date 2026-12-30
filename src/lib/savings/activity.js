import { addDaysToDateString, isValidDateString } from "./dates.js";
import {
  addMonthsToMonthKey,
  buildMonthGrid,
  monthKeyForDate,
} from "./calendar.js";

const DAY_MS = 86400000;

function dateToUtcMs(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function daysBetween(startDate, endDate) {
  return Math.round((dateToUtcMs(endDate) - dateToUtcMs(startDate)) / DAY_MS);
}

function isEligibleDate(date, challenge, today) {
  return isValidDateString(date)
    && date >= challenge.start_date
    && date <= challenge.end_date
    && date <= today;
}

function uniqueSavingDates(entries, challenge, today) {
  const dates = new Set();
  for (const entry of entries) {
    if (isEligibleDate(entry.saved_on, challenge, today)) {
      dates.add(entry.saved_on);
    }
  }
  return [...dates].sort();
}

export function summarizeStreaks({ entries, challenge, today }) {
  const dates = uniqueSavingDates(entries, challenge, today);
  const dateSet = new Set(dates);
  let currentStreak = 0;
  let currentEndDate = null;
  let longestStreak = 0;
  let run = 0;
  let previous = null;

  for (const date of dates) {
    if (previous && daysBetween(previous, date) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    longestStreak = Math.max(longestStreak, run);
    previous = date;
  }

  if (today >= challenge.start_date) {
    const todayInChallenge = today <= challenge.end_date;
    const yesterday = addDaysToDateString(today, -1);
    let anchor = null;

    if (todayInChallenge && dateSet.has(today)) {
      anchor = today;
    } else if (
      yesterday >= challenge.start_date
      && yesterday <= challenge.end_date
      && dateSet.has(yesterday)
    ) {
      anchor = yesterday;
    }

    if (anchor) {
      currentEndDate = anchor;
      let cursor = anchor;
      while (dateSet.has(cursor)) {
        currentStreak += 1;
        cursor = addDaysToDateString(cursor, -1);
      }
    }
  }

  return {
    currentStreak,
    currentEndDate,
    longestStreak: Math.max(longestStreak, currentStreak),
    savingDays: dates.length,
  };
}

export function summarizeCompletion({ entries, challenge, today }) {
  const streaks = summarizeStreaks({ entries, challenge, today });
  let lastSavedOn = null;
  for (const entry of entries) {
    if (!isValidDateString(entry.saved_on)) continue;
    if (lastSavedOn === null || entry.saved_on > lastSavedOn) lastSavedOn = entry.saved_on;
  }
  const daysTaken = lastSavedOn
    ? Math.max(1, daysBetween(challenge.start_date, lastSavedOn) + 1)
    : 0;
  return {
    daysTaken,
    savingDays: streaks.savingDays,
    longestStreak: streaks.longestStreak,
    lastSavedOn,
  };
}

function isMonthKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12 && addMonthsToMonthKey(value, 0) === value;
}

export function resolveHeatmapMonth({ challenge, today, month }) {
  const startMonth = monthKeyForDate(challenge.start_date);
  const referenceDate = today < challenge.start_date
    ? challenge.start_date
    : today > challenge.end_date
      ? challenge.end_date
      : today;
  const latestMonth = monthKeyForDate(referenceDate);
  const resolved = isMonthKey(month) && month >= startMonth && month <= latestMonth
    ? month
    : latestMonth;

  return {
    month: resolved,
    previous: resolved > startMonth ? addMonthsToMonthKey(resolved, -1) : null,
    next: resolved < latestMonth ? addMonthsToMonthKey(resolved, 1) : null,
  };
}

export function buildSavingHeatmap({ entries, challenge, month, today }) {
  const grid = buildMonthGrid(month);
  const monthSavingByDate = new Map();

  for (const entry of entries) {
    if (!isEligibleDate(entry.saved_on, challenge, today)) continue;
    if (entry.saved_on.slice(0, 7) !== month) continue;
    monthSavingByDate.set(
      entry.saved_on,
      (monthSavingByDate.get(entry.saved_on) ?? 0) + entry.amount_minor,
    );
  }

  const amounts = [...monthSavingByDate.values()];
  const maxDailyMinor = amounts.length ? Math.max(...amounts) : 0;
  const monthTotalMinor = amounts.reduce((sum, amount) => sum + amount, 0);
  const monthSavingDays = monthSavingByDate.size;

  const cells = grid.map((cell) => {
    if (!cell.inMonth) {
      return { ...cell, amountMinor: 0, level: null };
    }
    const amountMinor = monthSavingByDate.get(cell.date) ?? 0;
    const level = amountMinor > 0 && maxDailyMinor > 0
      ? Math.min(4, Math.max(1, Math.ceil((amountMinor / maxDailyMinor) * 4)))
      : 0;
    return { ...cell, amountMinor, level };
  });

  return {
    month,
    cells,
    maxDailyMinor,
    monthTotalMinor,
    monthSavingDays,
  };
}

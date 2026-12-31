import {
  buildSavingHeatmap,
  summarizeStreaks,
} from "@/lib/savings/activity";
import { formatMonthLabel, formatFullDate } from "@/lib/savings/calendar";
import { formatMoney } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import GlassSurface from "@/components/ui/GlassSurface";
import GlassArrowLink from "./GlassArrowLink";
import Stat from "./Stat";
import StreakFlame from "@/components/ui/StreakFlame";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const LEVEL_CLASSES = [
  "bg-deep-teal/[0.045] dark:bg-white/[0.055]",
  "bg-jade/20 dark:bg-mint/20",
  "bg-jade/35 dark:bg-mint/35",
  "bg-jade/55 dark:bg-mint/55",
  "bg-jade/80 dark:bg-mint/80",
];

function pluralDays(count) {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

export default function ActivityCard({
  challenge,
  entries,
  today,
  month,
  previousHref,
  nextHref,
  locale,
}) {
  const streaks = summarizeStreaks({ entries, challenge, today });
  const calendar = buildSavingHeatmap({ entries, challenge, month, today });
  const monthLabel = formatMonthLabel(month, locale);
  const currentSub = streaks.currentStreak > 0 && streaks.currentEndDate
    ? `Through ${formatSavedDate(streaks.currentEndDate, locale)}`
    : "A saving day starts a streak";
  const monthSummary = calendar.monthTotalMinor > 0
    ? `${formatMoney(calendar.monthTotalMinor, challenge.currency)} saved · ${calendar.monthSavingDays} ${calendar.monthSavingDays === 1 ? "saving day" : "saving days"}`
    : "No savings recorded this month";

  return (
    <GlassSurface
      role="region"
      aria-labelledby="activity-heading"
      className="mt-6"
      contentClassName="p-5 sm:p-6"
    >
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted dark:text-muted-dark">Activity</p>
          <h2 id="activity-heading" className="mt-1 text-xl font-bold tracking-tight">
            Saving calendar
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted dark:text-muted-dark">
            Streaks count consecutive days with at least one saved slot.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
            <Stat
              label="Current streak"
              valueIcon={<StreakFlame active={streaks.currentStreak > 0} />}
              value={pluralDays(streaks.currentStreak)}
              sub={currentSub}
            />
            <Stat
              label="Longest streak"
              valueIcon={<StreakFlame active={streaks.longestStreak > 0} />}
              value={pluralDays(streaks.longestStreak)}
              sub="Best consecutive run"
            />
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted dark:text-muted-dark">
            {pluralDays(streaks.savingDays)} with a saving across the challenge.
          </p>
        </div>

        <div className="w-full max-w-sm min-w-0 md:max-w-none">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{monthLabel}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted dark:text-muted-dark">{monthSummary}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <GlassArrowLink href={previousHref} label="Previous month" direction="previous" />
              <GlassArrowLink href={nextHref} label="Next month" direction="next" />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold opacity-55"
          >
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <ul aria-label={`${monthLabel} saving calendar`} className="mt-1.5 grid grid-cols-7 gap-1.5">
            {calendar.cells.map((cell) => {
              if (!cell.inMonth) {
                return <li key={cell.date} aria-hidden="true" className="aspect-square rounded-compact bg-transparent" />;
              }
              const label = cell.amountMinor > 0
                ? `${formatFullDate(cell.date, locale)}: ${formatMoney(cell.amountMinor, challenge.currency)} saved`
                : `${formatFullDate(cell.date, locale)}: no savings`;
              return (
                <li key={cell.date}>
                  <div
                    role="img"
                    aria-label={label}
                    title={label}
                    className={`aspect-square rounded-compact border border-deep-teal/[0.06] dark:border-white/[0.06] ${LEVEL_CLASSES[cell.level ?? 0]}`}
                  />
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex items-center justify-end gap-2 text-[11px] opacity-60">
            <span>Less</span>
            <span className="flex items-center gap-1" aria-hidden="true">
              {LEVEL_CLASSES.map((tone, index) => (
                <span
                  key={index}
                  className={`size-3.5 rounded-compact border border-deep-teal/[0.06] dark:border-white/[0.06] ${tone}`}
                />
              ))}
            </span>
            <span>More</span>
          </div>
        </div>
      </div>
    </GlassSurface>
  );
}

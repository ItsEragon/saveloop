import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import { resolveHeatmapMonth } from "@/lib/savings/activity";
import {
  CHART_RANGES,
  REPORT_PERIODS,
  buildProgressSeries,
  chartRangeLabel,
  periodLabel,
  periodNavigation,
  summarizePace,
  summarizeReportPeriod,
} from "@/lib/savings/reports";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import GlassTabs from "@/components/ui/GlassTabs";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import ActivityCard from "@/components/reports/ActivityCard";
import BudgetSuggestionsCard from "@/components/reports/BudgetSuggestionsCard";
import GlassArrowLink from "@/components/reports/GlassArrowLink";
import MilestonesCard from "@/components/reports/MilestonesCard";
import ProgressChart from "@/components/reports/ProgressChart";
import Stat from "@/components/reports/Stat";

function reportsHref({ period, anchor, range = "all", month }) {
  const params = new URLSearchParams({ period, anchor });
  if (range !== "all") params.set("range", range);
  if (month) params.set("month", month);
  return `/reports?${params.toString()}`;
}

function exportHref({ period, anchor }) {
  const params = new URLSearchParams({ period, anchor });
  return `/reports/export?${params.toString()}`;
}

export default function ReportsView({ challenge, entries, today, period, anchor, range, month }) {
  const locale = localeForCurrency(challenge.currency);
  const series = buildProgressSeries({ challenge, entries, today, range });
  const pace = summarizePace({ challenge, entries, today });
  const summary = summarizeReportPeriod({ challenge, entries, period, anchor, today });
  const navigation = periodNavigation({ challenge, period, anchor });
  const calendar = resolveHeatmapMonth({ challenge, today, month });
  const hrefFor = (overrides = {}) =>
    reportsHref({ period, anchor, range, month: calendar.month, ...overrides });

  const rangeTitle = chartRangeLabel(range);
  const windowRangeText = series.start === series.end
    ? formatSavedDate(series.start, locale)
    : `${formatSavedDate(series.start, locale)} – ${formatSavedDate(series.end, locale)}`;
  const paceAsOf = pace.upcoming
    ? `Starts ${formatSavedDate(challenge.start_date, locale)}`
    : pace.pastDue
      ? `Through ${formatSavedDate(challenge.end_date, locale)}`
      : `Through ${formatSavedDate(pace.asOfDate, locale)}`;
  const paceDeltaLabel = pace.upcoming
    ? "Pace"
    : pace.paceDeltaMinor > 0
      ? "Ahead of pace"
      : pace.paceDeltaMinor < 0
        ? "Behind pace"
        : "On pace";
  const paceDeltaValue = pace.upcoming
    ? "—"
    : formatMoney(Math.abs(pace.paceDeltaMinor), challenge.currency);

  let remainingLabel = "Remaining per day";
  let remainingValue = pace.requiredDailyMinor === null
    ? "—"
    : formatMoney(pace.requiredDailyMinor, challenge.currency);
  let remainingSub = `${pace.remainingDays} days left including today`;
  if (pace.remainingMinor === 0) {
    remainingLabel = "Remaining";
    remainingValue = formatMoney(0, challenge.currency);
    remainingSub = "Every slot is saved";
  } else if (pace.remainingDays === 0) {
    remainingLabel = "Remaining";
    remainingValue = formatMoney(pace.remainingMinor, challenge.currency);
    remainingSub = "Planned end date has passed";
  } else if (pace.upcoming) {
    remainingSub = `${pace.remainingDays} days from start`;
  }

  const coveredText = summary.coveredStart === summary.coveredEnd
    ? formatSavedDate(summary.coveredStart, locale)
    : `${formatSavedDate(summary.coveredStart, locale)} – ${formatSavedDate(summary.coveredEnd, locale)}`;
  const partialCoverage = summary.coveredStart !== summary.periodStart
    || summary.coveredEnd !== summary.periodEnd;
  const coverageLabel = partialCoverage ? `Covered ${coveredText}` : coveredText;
  const averagePerElapsed = summary.averagePerElapsedDayMinor === null
    ? "—"
    : formatMoney(summary.averagePerElapsedDayMinor, challenge.currency);
  const elapsedSub = summary.elapsedDays > 0
    ? `${summary.elapsedDays} elapsed ${summary.elapsedDays === 1 ? "day" : "days"} counted`
    : "No elapsed days yet";

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2">
        <p className="text-sm font-semibold text-jade dark:text-mint">Insights</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Reports</h1>
        <p className="mt-2 text-sm opacity-70">
          {challenge.name} · {formatSavedDate(challenge.start_date, locale)} – {formatSavedDate(challenge.end_date, locale)}
        </p>
      </section>

      <GlassSurface
        role="region"
        aria-labelledby="progress-heading"
        className="mt-6"
        contentClassName="p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-jade dark:text-mint">Progress</p>
            <h2 id="progress-heading" className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
              {formatMoney(series.totalMinor, challenge.currency)}
            </h2>
            <p className="mt-1 text-sm leading-relaxed opacity-70">
              {series.isAll ? "Saved so far" : "Saved in this window"} · {rangeTitle} · {windowRangeText}
            </p>
          </div>
          <GlassTabs
            value={range}
            items={CHART_RANGES.map((item) => ({
              value: item.value,
              label: item.label,
              href: hrefFor({ range: item.value }),
            }))}
            label="Chart range"
            fluid
            className="w-full md:w-[300px]"
          />
        </div>

        <ProgressChart
          key={`${range}-${period}-${anchor}`}
          data={series}
          currency={challenge.currency}
          locale={locale}
        />

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-deep-teal/10 pt-5 sm:grid-cols-4 dark:border-white/10">
          <Stat
            label="Saved so far"
            value={formatMoney(pace.totalSavedMinor, challenge.currency)}
            sub={`Target ${formatMoney(pace.targetMinor, challenge.currency)}`}
          />
          <Stat
            label="Pace target"
            value={formatMoney(pace.paceTargetMinor, challenge.currency)}
            sub={paceAsOf}
          />
          <Stat
            label={paceDeltaLabel}
            value={paceDeltaValue}
            sub={pace.upcoming ? "Saving is not open yet" : "Against the linear target"}
          />
          <Stat label={remainingLabel} value={remainingValue} sub={remainingSub} />
        </dl>
      </GlassSurface>

      <GlassSurface
        role="region"
        aria-labelledby="period-heading"
        className="mt-5"
        contentClassName="p-5 sm:p-6"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-jade dark:text-mint">Period report</p>
          <h2 id="period-heading" className="mt-1 text-2xl font-bold tracking-tight">
            {periodLabel(period, anchor, locale)}
          </h2>
          <p className="mt-1 text-sm opacity-70">{coverageLabel}</p>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <GlassTabs
            value={period}
            items={REPORT_PERIODS.map((item) => ({
              value: item.value,
              label: item.label,
              href: hrefFor({ period: item.value }),
            }))}
            label="Report period"
            fluid
            className="w-full md:w-[360px]"
          />
          <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end">
            <GlassPill>
              <a href={exportHref({ period, anchor })} download className={glassPillButtonClass}>
                Export CSV
              </a>
            </GlassPill>
            <div className="flex items-center gap-2">
              <GlassArrowLink
                href={navigation.previous ? hrefFor({ anchor: navigation.previous }) : null}
                label={`Previous ${period}`}
                direction="previous"
              />
              <GlassArrowLink
                href={navigation.next ? hrefFor({ anchor: navigation.next }) : null}
                label={`Next ${period}`}
                direction="next"
              />
            </div>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Saved" value={formatMoney(summary.totalMinor, challenge.currency)} />
          <Stat
            label="Entries"
            value={String(summary.entryCount)}
            sub={summary.entryCount === 1 ? "Recorded saving" : "Recorded savings"}
          />
          <Stat
            label="Saving days"
            value={String(summary.uniqueSavingDays)}
            sub={summary.uniqueSavingDays === 1 ? "Day with a saving" : "Days with a saving"}
          />
          <Stat label="Avg per elapsed day" value={averagePerElapsed} sub={elapsedSub} />
        </dl>

        <p className="mt-4 text-xs leading-relaxed opacity-60">
          {summary.elapsedDays > 0
            ? `${summary.elapsedDays} elapsed ${summary.elapsedDays === 1 ? "day" : "days"} counted in the daily average.`
            : "No elapsed days in this period yet."}
          {summary.uniqueSavingDays > 0
            ? ` ${formatMoney(summary.averagePerSavingDayMinor, challenge.currency)} per saving day.`
            : ""}
        </p>
      </GlassSurface>

      <ActivityCard
        challenge={challenge}
        entries={entries}
        today={today}
        month={calendar.month}
        previousHref={calendar.previous ? hrefFor({ month: calendar.previous }) : null}
        nextHref={calendar.next ? hrefFor({ month: calendar.next }) : null}
        locale={locale}
      />

      <MilestonesCard challenge={challenge} entries={entries} locale={locale} />

      <BudgetSuggestionsCard challenge={challenge} entries={entries} />
    </main>
  );
}

import Link from "next/link";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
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
import ProgressChart from "@/components/reports/ProgressChart";

function reportsHref({ period, anchor, range = "all" }) {
  const params = new URLSearchParams({ period, anchor });
  if (range !== "all") params.set("range", range);
  return `/reports?${params.toString()}`;
}

function exportHref({ period, anchor }) {
  const params = new URLSearchParams({ period, anchor });
  return `/reports/export?${params.toString()}`;
}

function PeriodChevron({ direction }) {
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

function Stat({ label, value, sub }) {
  return (
    <div className="min-w-0 rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055]">
      <dt className="text-xs font-medium opacity-65">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tracking-tight break-words tabular-nums">{value}</dd>
      {sub ? <dd className="mt-1 text-xs leading-relaxed opacity-60">{sub}</dd> : null}
    </div>
  );
}

export default function ReportsView({ challenge, entries, today, period, anchor, range }) {
  const locale = localeForCurrency(challenge.currency);
  const series = buildProgressSeries({ challenge, entries, today, range });
  const pace = summarizePace({ challenge, entries, today });
  const summary = summarizeReportPeriod({ challenge, entries, period, anchor, today });
  const navigation = periodNavigation({ challenge, period, anchor });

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
              href: reportsHref({ period, anchor, range: item.value }),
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
              href: reportsHref({ period: item.value, anchor, range }),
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
            {navigation.previous ? (
              <GlassPill className="shrink-0">
                <Link
                  href={reportsHref({ period, anchor: navigation.previous, range })}
                  scroll={false}
                  aria-label={`Previous ${period}`}
                  className="flex size-11 cursor-pointer items-center justify-center text-deep-teal outline-none transition-colors hover:text-jade dark:text-white dark:hover:text-mint"
                >
                  <PeriodChevron direction="previous" />
                </Link>
              </GlassPill>
            ) : (
              <span
                role="link"
                aria-disabled="true"
                aria-label={`Previous ${period}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-pill border border-deep-teal/10 text-deep-teal opacity-35 dark:border-white/10 dark:text-white"
              >
                <PeriodChevron direction="previous" />
              </span>
            )}
            {navigation.next ? (
              <GlassPill className="shrink-0">
                <Link
                  href={reportsHref({ period, anchor: navigation.next, range })}
                  scroll={false}
                  aria-label={`Next ${period}`}
                  className="flex size-11 cursor-pointer items-center justify-center text-deep-teal outline-none transition-colors hover:text-jade dark:text-white dark:hover:text-mint"
                >
                  <PeriodChevron direction="next" />
                </Link>
              </GlassPill>
            ) : (
              <span
                role="link"
                aria-disabled="true"
                aria-label={`Next ${period}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-pill border border-deep-teal/10 text-deep-teal opacity-35 dark:border-white/10 dark:text-white"
              >
                <PeriodChevron direction="next" />
              </span>
            )}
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
    </main>
  );
}

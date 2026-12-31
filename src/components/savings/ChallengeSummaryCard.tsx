import { formatMoney } from "@/lib/savings/currency";
import { summarizeStreaks } from "@/lib/savings/activity";
import { nextMilestone } from "@/lib/savings/milestones";
import GlassSurface from "@/components/ui/GlassSurface";
import MilestoneTrack from "@/components/savings/MilestoneTrack";
import ProgressRing from "@/components/savings/ProgressRing";
import Stat from "@/components/reports/Stat";
import StreakFlame from "@/components/ui/StreakFlame";

function pluralDays(count) {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

export default function ChallengeSummaryCard({ challenge, entries, summary, today, milestones }) {
  const streaks = summarizeStreaks({ entries, challenge, today });
  const next = nextMilestone(milestones);

  return (
    <GlassSurface
      role="region"
      aria-labelledby="summary-heading"
      className="mt-6"
      contentClassName="p-5 sm:p-6"
    >
      <h2 id="summary-heading" className="sr-only">Progress summary</h2>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4 sm:gap-6">
          <ProgressRing percent={summary.percent} size={132} strokeWidth={10} label="complete" />
          <div className="flex min-w-0 flex-1 flex-col items-center text-center">
            <p className="text-sm text-muted dark:text-muted-dark">Saved so far</p>
            <p className="mt-1 text-3xl font-medium tracking-tight tabular-nums sm:text-4xl">
              {formatMoney(summary.totalSavedMinor, challenge.currency)}
            </p>
            <div className="mt-1.5 text-sm leading-snug text-muted dark:text-muted-dark">
              <p>Target {formatMoney(summary.targetMinor, challenge.currency)}</p>
              <p className="tabular-nums">
                {formatMoney(summary.remainingMinor, challenge.currency)} to go
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 lg:pl-2">
          {next ? (
            <p>
              <span className="text-xs font-medium text-muted dark:text-muted-dark">Next milestone</span>
              <span className="mt-0.5 block text-base font-medium">{next.title}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-muted dark:text-muted-dark">
                {next.description}
              </span>
            </p>
          ) : (
            <p>
              <span className="text-base font-medium">All milestones reached</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-muted dark:text-muted-dark">
                Every milestone for this challenge is complete.
              </span>
            </p>
          )}
          <MilestoneTrack percent={summary.percent} className="mt-4" />
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-deep-teal/10 pt-5 dark:border-white/10">
        <Stat
          label="Slots completed"
          value={`${summary.completedSlots} / ${challenge.slot_count}`}
          boxed
          centered
        />
        <Stat
          label="Current streak"
          valueIcon={<StreakFlame active={streaks.currentStreak > 0} />}
          value={pluralDays(streaks.currentStreak)}
          boxed
          centered
        />
      </dl>
    </GlassSurface>
  );
}

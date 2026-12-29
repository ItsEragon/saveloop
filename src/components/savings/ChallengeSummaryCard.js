import { formatMoney } from "@/lib/savings/currency";
import { summarizeStreaks } from "@/lib/savings/activity";
import { nextMilestone } from "@/lib/savings/milestones";
import GlassSurface from "@/components/ui/GlassSurface";
import MilestoneTrack from "@/components/savings/MilestoneTrack";
import ProgressRing from "@/components/savings/ProgressRing";
import Stat from "@/components/reports/Stat";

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
        <div className="flex items-center gap-5 sm:gap-6">
          <ProgressRing percent={summary.percent} size={132} strokeWidth={10} label="complete" />
          <div className="min-w-0">
            <p className="text-sm opacity-70">Saved so far</p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {formatMoney(summary.totalSavedMinor, challenge.currency)}
            </p>
            <p className="mt-1 text-sm opacity-65">
              Target {formatMoney(summary.targetMinor, challenge.currency)}
            </p>
          </div>
        </div>

        <div className="min-w-0 flex-1 lg:pl-2">
          <div className="rounded-inset bg-jade/5 p-4 dark:bg-white/5">
            <p className="text-xs font-semibold text-jade dark:text-mint">Next milestone</p>
            {next ? (
              <>
                <p className="mt-1 text-base font-bold">{next.title}</p>
                <p className="mt-1 text-sm leading-relaxed opacity-70">{next.description}</p>
              </>
            ) : (
              <>
                <p className="mt-1 text-base font-bold">All milestones reached</p>
                <p className="mt-1 text-sm leading-relaxed opacity-70">
                  Every milestone for this challenge is complete.
                </p>
              </>
            )}
          </div>
          <MilestoneTrack percent={summary.percent} className="mt-5" />
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-deep-teal/10 pt-5 sm:grid-cols-4 dark:border-white/10">
        <Stat label="Slots completed" value={`${summary.completedSlots} / ${challenge.slot_count}`} />
        <Stat label="Slots left" value={String(summary.remainingSlots)} />
        <Stat label="Amount left" value={formatMoney(summary.remainingMinor, challenge.currency)} />
        <Stat
          label="Current streak"
          value={pluralDays(streaks.currentStreak)}
          sub={`Longest ${pluralDays(streaks.longestStreak)}`}
        />
      </dl>
    </GlassSurface>
  );
}

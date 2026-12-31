import { formatMoney } from "@/lib/savings/currency";
import { summarizeCompletion } from "@/lib/savings/activity";
import Button from "@/components/ui/Button";
import GlassSurface from "@/components/ui/GlassSurface";

function pluralDays(count) {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

export default function CompletionSummaryCard({ challenge, entries, summary, today }) {
  const completion = summarizeCompletion({ entries, challenge, today });

  return (
    <GlassSurface
      role="region"
      aria-labelledby="completion-heading"
      className="card-enter mt-6"
      contentClassName="p-5 sm:p-6"
    >
      <p className="text-sm font-semibold text-jade dark:text-mint">Challenge completed</p>
      <h2 id="completion-heading" className="mt-1 text-2xl font-bold tracking-tight">
        Every slot is saved
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
        Undo an entry if you need to correct it.
      </p>
      <dl className="mt-4 divide-y divide-deep-teal/10 border-y border-deep-teal/10 dark:divide-white/10 dark:border-white/10">
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-sm text-muted dark:text-muted-dark">Total saved</dt>
          <dd className="text-right text-xl font-semibold tracking-tight break-words tabular-nums">
            {formatMoney(summary.totalSavedMinor, challenge.currency)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-sm text-muted dark:text-muted-dark">Days taken</dt>
          <dd className="text-right">
            <span className="block text-xl font-semibold tracking-tight tabular-nums">
              {pluralDays(completion.daysTaken)}
            </span>
            <span className="block text-xs text-muted dark:text-muted-dark">
              {completion.savingDays} saving {completion.savingDays === 1 ? "day" : "days"}
            </span>
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-sm text-muted dark:text-muted-dark">Longest streak</dt>
          <dd className="text-right text-xl font-semibold tracking-tight tabular-nums">
            {pluralDays(completion.longestStreak)}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button href="/challenges/new">Start another challenge</Button>
        <Button href="/history">View history</Button>
      </div>
    </GlassSurface>
  );
}

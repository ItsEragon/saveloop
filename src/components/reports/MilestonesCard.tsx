import { summarizeMilestones } from "@/lib/savings/milestones";
import { formatSavedDate } from "@/lib/savings/dates";
import GlassSurface from "@/components/ui/GlassSurface";

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className="size-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M2 6.2 4.7 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MilestonesCard({ challenge, entries, locale }) {
  const milestones = summarizeMilestones({ challenge, entries });
  const achievedCount = milestones.filter((item) => item.achieved).length;

  return (
    <GlassSurface
      role="region"
      aria-labelledby="milestones-heading"
      className="mt-5"
      contentClassName="p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="milestones-heading" className="text-xl font-bold tracking-tight">
            Milestones
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted dark:text-muted-dark">
            Derived from confirmed savings. Undo recalculates them.
          </p>
        </div>
        <p className="text-xs font-medium tabular-nums text-muted dark:text-muted-dark">
          {achievedCount} of {milestones.length} reached
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {milestones.map((item) => (
          <li
            key={item.id}
            className={`min-w-0 rounded-inset border p-3 sm:p-4 ${
              item.achieved
                ? "border-jade/25 bg-jade/[0.07] dark:border-mint/25 dark:bg-mint/[0.07]"
                : "border-transparent bg-deep-teal/[0.045] dark:bg-white/[0.055]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className={`text-xs leading-tight font-semibold ${item.achieved ? "text-jade dark:text-mint" : ""}`}>
                {item.title}
              </p>
              {item.achieved ? (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-pill bg-jade text-white dark:bg-mint dark:text-deep-teal">
                  <CheckIcon />
                </span>
              ) : (
                <span aria-hidden="true" className="mt-0.5 block size-2 shrink-0 rounded-pill bg-deep-teal/20 dark:bg-white/20" />
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted dark:text-muted-dark">{item.description}</p>
            <p className="mt-2 text-[11px] leading-relaxed font-medium tabular-nums text-muted dark:text-muted-dark">
              {item.achieved && item.earnedOn ? `Earned ${formatSavedDate(item.earnedOn, locale)}` : "Not yet"}
            </p>
          </li>
        ))}
      </ul>
    </GlassSurface>
  );
}

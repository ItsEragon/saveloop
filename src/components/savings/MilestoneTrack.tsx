const THRESHOLDS = [25, 50, 75, 100];
const LABELS = [0, 25, 50, 75, 100];

export default function MilestoneTrack({ percent = 0, className = "" }) {
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className={className}>
      <div className="relative h-2">
        <div className="absolute inset-0 overflow-hidden rounded-pill bg-deep-teal/10 dark:bg-white/10">
          <div
            className="h-full rounded-pill bg-jade transition-[width] duration-700 ease-[var(--ease-ios)] motion-reduce:transition-none dark:bg-mint"
            style={{ width: `${clamped}%`, minWidth: clamped > 0 ? "0.5rem" : 0 }}
          />
        </div>
        {THRESHOLDS.map((threshold) => (
          <span
            key={threshold}
            aria-hidden="true"
            style={{ left: `${threshold}%` }}
            className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 transition-colors duration-500 ease-[var(--ease-ios)] motion-reduce:transition-none ${
              clamped >= threshold
                ? "border-jade bg-jade dark:border-mint dark:bg-mint"
                : "border-deep-teal/20 bg-white dark:border-white/25 dark:bg-deep-teal"
            }`}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums text-muted dark:text-muted-dark" aria-hidden="true">
        {LABELS.map((label) => (
          <span
            key={label}
            style={label === 0 || label === 100 ? undefined : { left: `${label}%` }}
            className={
              label === 0
                ? "absolute left-0"
                : label === 100
                  ? "absolute right-0"
                  : "absolute -translate-x-1/2"
            }
          >
            {label}%
          </span>
        ))}
      </div>
      <span className="sr-only">Milestone track: 0, 25, 50, 75 and 100 percent.</span>
    </div>
  );
}

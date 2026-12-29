const THRESHOLDS = [25, 50, 75, 100];

export default function MilestoneTrack({ percent = 0, className = "" }) {
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className={className}>
      <div className="relative h-2 rounded-pill bg-deep-teal/10 dark:bg-white/10">
        <div
          className="h-full origin-left rounded-pill bg-jade transition-transform duration-700 ease-[var(--ease-ios)] motion-reduce:transition-none dark:bg-mint"
          style={{ transform: `scaleX(${clamped / 100})` }}
        />
        {THRESHOLDS.map((threshold) => (
          <span
            key={threshold}
            aria-hidden="true"
            style={{ left: `${threshold}%` }}
            className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 ${
              clamped >= threshold
                ? "border-jade bg-jade dark:border-mint dark:bg-mint"
                : "border-deep-teal/20 bg-white dark:border-white/25 dark:bg-deep-teal"
            }`}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums opacity-60" aria-hidden="true">
        {THRESHOLDS.map((threshold) => (
          <span
            key={threshold}
            style={threshold === 100 ? undefined : { left: `${threshold}%` }}
            className={threshold === 100 ? "absolute right-0" : "absolute -translate-x-1/2"}
          >
            {threshold}%
          </span>
        ))}
      </div>
      <span className="sr-only">Milestone track: 25, 50, 75 and 100 percent.</span>
    </div>
  );
}

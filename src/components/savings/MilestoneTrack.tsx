import { Progress, ProgressTrack } from "@/components/ui/liqui/progress";

const LABELS = [0, 25, 50, 75, 100];

export default function MilestoneTrack({ percent = 0, className = "" }) {
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className={className}>
      <Progress value={clamped} className="gap-0">
        <ProgressTrack />
      </Progress>
      <div className="relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums" aria-hidden="true">
        {LABELS.map((label) => (
          <span
            key={label}
            style={label === 0 || label === 100 ? undefined : { left: `${label}%` }}
            className={`absolute transition-colors duration-500 ease-[var(--ease-ios)] motion-reduce:transition-none ${
              label === 0
                ? "left-0"
                : label === 100
                  ? "right-0"
                  : "-translate-x-1/2"
            } ${clamped >= label ? "text-jade dark:text-mint" : "text-muted dark:text-muted-dark"}`}
          >
            {label}%
          </span>
        ))}
      </div>
      <span className="sr-only">Milestone track: 0, 25, 50, 75 and 100 percent.</span>
    </div>
  );
}

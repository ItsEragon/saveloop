import { formatPercent } from "@/lib/savings/calculations";

export default function ProgressRing({
  percent = 0,
  size = 132,
  strokeWidth = 10,
  label = "",
  className = "",
}) {
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const text = formatPercent(clamped);
  const large = size >= 110;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-valuetext={text}
      aria-label={label ? `${label} progress` : "Savings progress"}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-deep-teal/10 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-jade transition-[stroke-dashoffset] duration-700 ease-[var(--ease-ios)] motion-reduce:transition-none dark:stroke-mint"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-bold leading-none tracking-tight tabular-nums ${
            large
              ? text.length > 4 ? "text-xl" : "text-2xl sm:text-3xl"
              : "text-xs"
          }`}
        >
          {text}
        </span>
        {label ? (
          <span className="mt-1 text-[10px] font-semibold text-muted dark:text-muted-dark">{label}</span>
        ) : null}
      </span>
    </div>
  );
}

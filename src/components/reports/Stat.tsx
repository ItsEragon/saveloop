import type { ReactNode } from "react";

export interface StatProps {
  label: string;
  value: string;
  sub?: string;
  boxed?: boolean;
  centered?: boolean;
  valueIcon?: ReactNode;
}

export default function Stat({ label, value, sub, boxed = false, centered = false, valueIcon }: StatProps) {
  return (
    <div
      className={`min-w-0 ${
        boxed
          ? `rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055] ${
              centered ? "flex flex-col items-center justify-center text-center" : ""
            }`
          : "border-t border-deep-teal/10 pt-3 dark:border-white/10"
      }`}
    >
      <dt className="text-xs font-medium text-muted dark:text-muted-dark">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tracking-tight break-words tabular-nums sm:text-xl">
        <span className="inline-flex items-center gap-1.5">
          {value}
          {valueIcon}
        </span>
      </dd>
      {sub ? (
        <dd className="mt-1 text-xs leading-relaxed text-muted dark:text-muted-dark">{sub}</dd>
      ) : null}
    </div>
  );
}

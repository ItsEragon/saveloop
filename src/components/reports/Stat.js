export default function Stat({ label, value, sub, centered = false }) {
  return (
    <div
      className={`min-w-0 rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055] ${
        centered ? "flex flex-col items-center text-center" : ""
      }`}
    >
      <dt className="text-xs font-medium text-muted dark:text-muted-dark">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tracking-tight break-words tabular-nums">{value}</dd>
      {sub ? <dd className="mt-1 text-xs leading-relaxed text-muted dark:text-muted-dark">{sub}</dd> : null}
    </div>
  );
}

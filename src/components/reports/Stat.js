export default function Stat({ label, value, sub }) {
  return (
    <div className="min-w-0 rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055]">
      <dt className="text-xs font-medium opacity-65">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tracking-tight break-words tabular-nums">{value}</dd>
      {sub ? <dd className="mt-1 text-xs leading-relaxed opacity-60">{sub}</dd> : null}
    </div>
  );
}

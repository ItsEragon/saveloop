import { getChallengeTemplate } from "@/config/challenges";

function MedalIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      <circle cx="8" cy="5.4" r="3.15" fill="currentColor" fillOpacity="0.14" />
      <path
        d="M6.15 8.45 5 14l3-1.75L11 14l-1.15-5.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function TemplateBadge({ templateKey, className = "" }) {
  const template = getChallengeTemplate(templateKey);
  if (!template) return null;
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-jade/20 bg-white/70 px-3 text-xs font-semibold text-jade dark:border-mint/20 dark:bg-white/10 dark:text-mint ${className}`}
    >
      <MedalIcon />
      <span>
        {template.nickname} · {template.shortLabel}
      </span>
    </span>
  );
}

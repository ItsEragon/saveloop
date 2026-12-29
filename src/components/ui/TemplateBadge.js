import { getChallengeTemplate } from "@/config/challenges";

function StarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinejoin="round"
    >
      <path d="M8 1.7 9.9 5.6l4.3.6-3.1 3 .7 4.3L8 11.4l-3.8 2.1.7-4.3-3.1-3 4.3-.6L8 1.7Z" />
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
      <StarIcon />
      <span>
        {template.nickname} · {template.shortLabel}
      </span>
    </span>
  );
}

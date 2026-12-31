import { getChallengeTemplate } from "@/config/challenges";

function MedalIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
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
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-muted dark:text-muted-dark ${className}`}
    >
      <span className="text-muted dark:text-muted-dark">
        <MedalIcon />
      </span>
      <span>
        {template.nickname} · {template.shortLabel}
      </span>
    </span>
  );
}

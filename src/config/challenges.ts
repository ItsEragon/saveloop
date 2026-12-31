export const CHALLENGE_TEMPLATES = Object.freeze([
  Object.freeze({
    key: "starter_30",
    version: 1,
    days: 30,
    slots: 30,
    nickname: "Starter",
    label: "30-Day Challenge",
    shortLabel: "30 days",
    defaultName: "30-Day Savings",
    description: "A small first win.",
  }),
  Object.freeze({
    key: "builder_60",
    version: 1,
    days: 60,
    slots: 60,
    nickname: "Builder",
    label: "60-Day Challenge",
    shortLabel: "60 days",
    defaultName: "60-Day Savings",
    description: "Keep the habit going.",
  }),
  Object.freeze({
    key: "stretch_90",
    version: 1,
    days: 90,
    slots: 90,
    nickname: "Climber",
    label: "90-Day Challenge",
    shortLabel: "90 days",
    defaultName: "90-Day Savings",
    description: "Build a steady rhythm.",
  }),
  Object.freeze({
    key: "standard",
    version: 1,
    days: 365,
    slots: 365,
    nickname: "Marathon",
    label: "365-Day Challenge",
    shortLabel: "365 days",
    defaultName: "365-Day Savings",
    description: "The full year challenge.",
  }),
] as const);

export type ChallengeTemplate = (typeof CHALLENGE_TEMPLATES)[number];
export type ChallengeTemplateKey = ChallengeTemplate["key"];

export const DEFAULT_TEMPLATE_KEY = "standard";
export const HOME_EXTEND_MIN_PROGRESS_PERCENT = 80;

const EXTEND_ONLY_PUBLIC = new Set<string>(["starter_30", "builder_60", "stretch_90"]);

const BY_KEY = new Map<string, ChallengeTemplate>(CHALLENGE_TEMPLATES.map((template) => [template.key, template]));
const NEXT_KEY = new Map<string, ChallengeTemplateKey>([
  ["starter_30", "builder_60"],
  ["builder_60", "stretch_90"],
  ["stretch_90", "standard"],
]);

export function getChallengeTemplate(key: unknown): ChallengeTemplate | null {
  return typeof key === "string" ? BY_KEY.get(key) ?? null : null;
}

export function isChallengeTemplateKey(key: unknown): key is ChallengeTemplateKey {
  return typeof key === "string" && BY_KEY.has(key);
}

export function nextChallengeTemplate(key: string | undefined): ChallengeTemplate | null {
  const nextKey = key ? NEXT_KEY.get(key) : undefined;
  return nextKey ? (BY_KEY.get(nextKey) ?? null) : null;
}

export function templateSlotCountFor(key: string | undefined): number | null {
  if (!key) return null;
  const template = BY_KEY.get(key);
  return template ? template.slots : null;
}

// The dashboard stays quiet until most of the challenge is complete; /challenges still allows early extension.
export function shouldShowHomeExtend({ challenge, progressPercent, today }: { challenge?: { template_key?: string; archived_at?: string | null; end_date?: string } | null; progressPercent?: number; today?: unknown }): boolean {
  const templateKey = challenge?.template_key;
  return typeof templateKey === "string"
    && EXTEND_ONLY_PUBLIC.has(templateKey)
    && !challenge?.archived_at
    && typeof today === "string"
    && typeof challenge?.end_date === "string"
    && today <= challenge.end_date
    && Number(progressPercent) >= HOME_EXTEND_MIN_PROGRESS_PERCENT;
}

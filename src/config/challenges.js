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
]);

export const DEFAULT_TEMPLATE_KEY = "standard";
export const HOME_EXTEND_MIN_PROGRESS_PERCENT = 80;

const EXTEND_ONLY_PUBLIC = new Set(["starter_30", "builder_60", "stretch_90"]);

const BY_KEY = new Map(CHALLENGE_TEMPLATES.map((template) => [template.key, template]));
const NEXT_KEY = new Map([
  ["starter_30", "builder_60"],
  ["builder_60", "stretch_90"],
  ["stretch_90", "standard"],
]);

export function getChallengeTemplate(key) {
  return BY_KEY.get(key) ?? null;
}

export function isChallengeTemplateKey(key) {
  return BY_KEY.has(key);
}

export function nextChallengeTemplate(key) {
  const nextKey = NEXT_KEY.get(key);
  return nextKey ? BY_KEY.get(nextKey) : null;
}

export function templateSlotCountFor(key) {
  return BY_KEY.get(key)?.slots ?? null;
}

// The dashboard stays quiet until most of the challenge is complete; /challenges still allows early extension.
export function shouldShowHomeExtend({ challenge, progressPercent, today }) {
  return EXTEND_ONLY_PUBLIC.has(challenge?.template_key)
    && !challenge?.archived_at
    && typeof today === "string"
    && today <= challenge.end_date
    && Number(progressPercent) >= HOME_EXTEND_MIN_PROGRESS_PERCENT;
}

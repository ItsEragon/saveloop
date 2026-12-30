import { getCurrency } from "../savings/currency";
import { isValidDateString, localDateInTimeZone } from "../savings/dates";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): boolean {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isValidTimeZone(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

export function parseIntegerField(
  value: unknown,
  { min = 0, max = Number.MAX_SAFE_INTEGER }: { min?: number; max?: number } = {},
): number | null {
  if (typeof value !== "string" || !/^(0|[1-9]\d*)$/.test(value.trim())) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

export interface ChallengeSetupValues {
  name: string;
  currency: string;
  timezone: string;
  startDate: string;
}

export interface ChallengeSetupResult {
  valid: boolean;
  values: ChallengeSetupValues;
  errors: Partial<Record<keyof ChallengeSetupValues, string>>;
}

export function validateChallengeSetup(
  input: Record<string, unknown> | null | undefined,
  { today }: { today?: string } = {},
): ChallengeSetupResult {
  const values = {
    name: String(input?.name ?? "").trim(),
    currency: String(input?.currency ?? "").trim(),
    timezone: String(input?.timezone ?? "").trim(),
    startDate: String(input?.startDate ?? "").trim(),
  };
  const errors: Partial<Record<keyof ChallengeSetupValues, string>> = {};

  if (values.name.length < 1 || values.name.length > 80) {
    errors.name = "Use a name between 1 and 80 characters.";
  }
  if (!getCurrency(values.currency)) {
    errors.currency = "Choose INR, USD, EUR or GBP.";
  }
  const validTimezone = isValidTimeZone(values.timezone);
  if (!validTimezone) {
    errors.timezone = "Enter a valid IANA time zone, such as Asia/Kolkata.";
  }
  if (!isValidDateString(values.startDate)) {
    errors.startDate = "Choose a valid start date.";
  } else if (validTimezone) {
    const minimumDate = today ?? localDateInTimeZone(values.timezone);
    if (values.startDate < minimumDate) {
      errors.startDate = "Start date can't be in the past.";
    }
  }

  return { valid: Object.keys(errors).length === 0, values, errors };
}

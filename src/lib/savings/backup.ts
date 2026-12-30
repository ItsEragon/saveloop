import { getChallengeTemplate } from "../../config/challenges";
import { getCurrency } from "./currency";
import { endDateForSlots, isValidDateString, localDateInTimeZone } from "./dates";
import { isValidTimeZone } from "../validation/challenge";

export const BACKUP_FORMAT = "saveloop-backup";
export const BACKUP_VERSION = 2;
export const LEGACY_BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 512 * 1024;

const ISO_TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function toIsoTimestamp(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseIsoTimestamp(value: unknown): Date | null {
  if (typeof value !== "string" || !ISO_TIMESTAMP_PATTERN.test(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function buildBackupDocument({
  profile,
  challenges,
  activeChallengeId = null,
  exportedAt = new Date(),
}: {
  profile?: any;
  challenges?: any[];
  activeChallengeId?: string | null;
  exportedAt?: Date;
}) {
  const normalized = (challenges ?? []).map((item) => {
    const challenge = item.challenge ?? item;
    const entries = item.entries ?? challenge.entries ?? [];
    return { id: challenge.id, challenge, entries };
  });
  const foundIndex = normalized.findIndex((item) => item.id === activeChallengeId);
  const activeIndex = normalized.length === 0
    ? null
    : foundIndex >= 0 ? foundIndex : 0;
  const fallbackCurrency = normalized[0]?.challenge.currency ?? "INR";
  const fallbackTimezone = normalized[0]?.challenge.timezone ?? "Asia/Kolkata";

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: toIsoTimestamp(exportedAt),
    active_challenge_index: activeIndex,
    profile: profile
      ? {
          display_name: profile.display_name ?? null,
          preferred_currency: profile.preferred_currency ?? fallbackCurrency,
          timezone: profile.timezone ?? fallbackTimezone,
          locale: profile.locale ?? null,
        }
      : {
          display_name: null,
          preferred_currency: fallbackCurrency,
          timezone: fallbackTimezone,
          locale: null,
        },
    challenges: normalized.map(({ challenge, entries }) => ({
      name: challenge.name,
      template_key: challenge.template_key ?? "standard",
      template_version: Number(challenge.template_version ?? 1),
      currency: challenge.currency,
      currency_exponent: Number(challenge.currency_exponent ?? 2),
      timezone: challenge.timezone,
      start_date: challenge.start_date,
      end_date: challenge.end_date,
      minimum_amount_minor: Number(challenge.minimum_amount_minor),
      increment_minor: Number(challenge.increment_minor),
      slot_count: Number(challenge.slot_count),
      origin_key: challenge.origin_key ?? null,
      archived_at: toIsoTimestamp(challenge.archived_at),
      created_at: toIsoTimestamp(challenge.created_at),
      entries: [...entries]
        .map((entry) => ({
          slot_number: Number(entry.slot_number),
          amount_minor: Number(entry.amount_minor),
          saved_on: entry.saved_on,
          created_at: toIsoTimestamp(entry.created_at),
        }))
        .sort((a, b) => a.slot_number - b.slot_number),
    })),
  };
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  value: any;
}

export function validateBackupDocument(
  input: unknown,
  { now = new Date() }: { now?: Date } = {},
): BackupValidationResult {
  const errors: string[] = [];
  const fail = (): BackupValidationResult => ({ valid: false, errors, value: null });

  if (!isPlainObject(input)) {
    errors.push("Backup must be a JSON object.");
    return fail();
  }
  if (input.format !== BACKUP_FORMAT) {
    errors.push("This is not a SaveLoop backup file.");
  }
  if (input.version !== LEGACY_BACKUP_VERSION && input.version !== BACKUP_VERSION) {
    errors.push("This backup version is not supported.");
  }
  if (!parseIsoTimestamp(input.exported_at)) {
    errors.push("The backup export timestamp is invalid.");
  }

  let profile: any = null;
  if (input.profile !== undefined && input.profile !== null) {
    if (!isPlainObject(input.profile)) {
      errors.push("The backup profile is invalid.");
    } else {
      const {
        display_name: displayName,
        preferred_currency: preferredCurrency,
        timezone,
        locale,
      } = input.profile;
      if (displayName !== null && displayName !== undefined
        && (typeof displayName !== "string" || displayName.trim().length > 100)) {
        errors.push("The backup display name is invalid.");
      }
      if (preferredCurrency !== null && preferredCurrency !== undefined && !getCurrency(preferredCurrency)) {
        errors.push("The backup preferred currency is not supported.");
      }
      if (timezone !== null && timezone !== undefined && !isValidTimeZone(timezone)) {
        errors.push("The backup profile time zone is invalid.");
      }
      if (locale !== null && locale !== undefined
        && (typeof locale !== "string" || locale.trim().length > 35)) {
        errors.push("The backup locale is invalid.");
      }
      profile = {
        display_name: typeof displayName === "string" ? displayName.trim() || null : null,
        preferred_currency: preferredCurrency ?? null,
        timezone: timezone ?? null,
        locale: typeof locale === "string" ? locale.trim() || null : null,
      };
    }
  }

  const legacy = input.version === LEGACY_BACKUP_VERSION;
  if (!Array.isArray(input.challenges)
    || input.challenges.length < 1
    || input.challenges.length > 50) {
    errors.push("A backup must contain between 1 and 50 challenges.");
    return fail();
  }
  if (legacy && input.challenges.length !== 1) {
    errors.push("A version 1 backup must contain one challenge.");
    return fail();
  }

  let activeChallengeIndex: number | undefined;
  if (legacy) {
    activeChallengeIndex = 0;
  } else if (Number.isInteger(input.active_challenge_index)
    && input.active_challenge_index >= 0
    && input.active_challenge_index < input.challenges.length) {
    activeChallengeIndex = input.active_challenge_index;
  } else {
    errors.push("The active challenge selection is invalid.");
  }

  const challenges: any[] = [];
  let seenInitial = false;
  for (const source of input.challenges) {
    if (!isPlainObject(source)) {
      errors.push("A challenge in the backup is invalid.");
      continue;
    }
    const name = typeof source.name === "string" ? source.name.trim() : "";
    if (name.length < 1 || name.length > 80) errors.push("A challenge name is invalid.");
    const template = getChallengeTemplate(source.template_key);
    if (!template || source.template_version !== 1) {
      errors.push("A challenge template is not supported.");
      continue;
    }
    if (legacy && template.key !== "standard") {
      errors.push("A version 1 backup must contain a standard challenge.");
    }
    if (!getCurrency(source.currency)) errors.push("A challenge currency is not supported.");
    if (source.currency_exponent !== 2 || source.minimum_amount_minor !== 100
      || source.increment_minor !== 100 || source.slot_count !== template.slots) {
      errors.push("A challenge's terms do not match its template.");
    }
    if (!isValidTimeZone(source.timezone)) errors.push("A challenge time zone is invalid.");
    if (!isValidDateString(source.start_date) || !isValidDateString(source.end_date)
      || source.end_date !== endDateForSlots(source.start_date, template.slots)) {
      errors.push("A challenge's dates are invalid.");
    }
    const originKey = source.origin_key ?? null;
    if (legacy && originKey !== "initial") {
      errors.push("A version 1 backup must contain the initial challenge.");
    } else if (originKey !== null && originKey !== "initial") {
      errors.push("A challenge origin is not supported.");
    }
    if (originKey === "initial") {
      if (seenInitial) errors.push("The backup contains duplicate initial challenges.");
      seenInitial = true;
    }
    const createdAt = parseIsoTimestamp(source.created_at);
    if (!createdAt || createdAt.getTime() > now.getTime()) {
      errors.push("A challenge creation date is invalid.");
    }
    let archivedAt = null;
    if (source.archived_at !== null && source.archived_at !== undefined) {
      const parsed = parseIsoTimestamp(source.archived_at);
      if (!parsed || parsed.getTime() > now.getTime()) {
        errors.push("A challenge archive date is invalid.");
      } else {
        archivedAt = source.archived_at;
      }
    }

    const entries: any[] = [];
    if (!Array.isArray(source.entries) || source.entries.length > template.slots) {
      errors.push("A challenge's entries list is invalid.");
    } else if (errors.length === 0) {
      const seen = new Set<number>();
      for (const raw of source.entries) {
        if (!isPlainObject(raw)) {
          errors.push("An entry in the backup is invalid.");
          continue;
        }
        const slot = raw.slot_number;
        const amount = raw.amount_minor;
        const expectedAmount = Number.isInteger(slot) ? 100 + (slot - 1) * 100 : null;
        if (!Number.isInteger(slot) || slot < 1 || slot > template.slots) {
          errors.push("An entry slot is outside its challenge.");
          continue;
        }
        if (seen.has(slot)) errors.push("The backup contains duplicate slots.");
        seen.add(slot);
        if (amount !== expectedAmount) errors.push("An entry amount does not match its slot.");
        const entryCreatedAt = parseIsoTimestamp(raw.created_at);
        if (!entryCreatedAt || entryCreatedAt.getTime() > now.getTime()) {
          errors.push("An entry creation date is invalid.");
          continue;
        }
        if (!isValidDateString(raw.saved_on)) {
          errors.push("An entry saving date is invalid.");
          continue;
        }
        if (raw.saved_on !== localDateInTimeZone(source.timezone, entryCreatedAt)
          || raw.saved_on < source.start_date) {
          errors.push("An entry saving date does not match its timestamp or challenge start.");
        }
        entries.push({
          slot_number: slot,
          amount_minor: amount,
          saved_on: raw.saved_on,
          created_at: raw.created_at,
        });
      }
    }

    challenges.push({
      name,
      template_key: template.key,
      template_version: 1,
      currency: source.currency,
      currency_exponent: 2,
      timezone: source.timezone,
      start_date: source.start_date,
      end_date: source.end_date,
      minimum_amount_minor: 100,
      increment_minor: 100,
      slot_count: template.slots,
      origin_key: originKey,
      archived_at: archivedAt,
      created_at: source.created_at,
      entries: entries.sort((a, b) => a.slot_number - b.slot_number),
    });
  }

  if (errors.length > 0) return fail();

  return {
    valid: true,
    errors: [],
    value: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exported_at: input.exported_at,
      active_challenge_index: activeChallengeIndex,
      profile,
      challenges,
    },
  };
}

export function parseBackupText(text: string, options?: { now?: Date }): BackupValidationResult {
  if (typeof text !== "string" || !text.trim()) {
    return { valid: false, errors: ["Choose a SaveLoop backup file."], value: null };
  }
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) {
    return { valid: false, errors: ["This backup file is too large."], value: null };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { valid: false, errors: ["This file is not valid JSON."], value: null };
  }
  return validateBackupDocument(parsed, options);
}

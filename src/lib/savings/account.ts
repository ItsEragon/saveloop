import type { SupabaseClient } from "@supabase/supabase-js";
import { formatSavedDate, localDateInTimeZone } from "./dates";

const DEFAULT_LOCALE = "en-IN";
const DEFAULT_TIMEZONE = "UTC";

export const INACTIVE_EMPTY_ACCOUNT_MONTHS = 6;
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

export interface AccountDeletionStatus {
  scheduled: boolean;
  purgeAfter: string | null;
}

export async function loadAccountDeletionStatus(client: SupabaseClient): Promise<AccountDeletionStatus> {
  const { data, error } = await client.rpc("get_account_deletion_status");
  if (error) throw error;
  const payload = data as { scheduled?: unknown; purge_after?: unknown } | null;
  return {
    scheduled: payload?.scheduled === true,
    purgeAfter: typeof payload?.purge_after === "string" ? payload.purge_after : null,
  };
}

export function formatAccountDate(
  value: string | null | undefined,
  { timezone = DEFAULT_TIMEZONE, locale = DEFAULT_LOCALE }: { timezone?: string; locale?: string } = {},
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatSavedDate(localDateInTimeZone(timezone, date), locale);
}

export function normalizeDisplayName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 80);
}

type UserMetadataInput = Record<string, unknown> | null | undefined;

function userMetadataOf(userMetadata: UserMetadataInput): Record<string, unknown> {
  return userMetadata && typeof userMetadata === "object" ? userMetadata : {};
}

export function getAccountName({
  displayName,
  userMetadata,
}: { displayName?: string | null; userMetadata?: UserMetadataInput } = {}): string {
  const chosen = normalizeDisplayName(displayName);
  if (chosen) return chosen;
  const meta = userMetadataOf(userMetadata);
  const given = normalizeDisplayName(meta.given_name);
  if (given) return given;
  return normalizeDisplayName(meta.full_name) || normalizeDisplayName(meta.name);
}

export function getGreetingName({
  displayName,
  userMetadata,
}: { displayName?: string | null; userMetadata?: UserMetadataInput } = {}): string {
  const chosen = normalizeDisplayName(displayName);
  if (chosen) return chosen;
  const meta = userMetadataOf(userMetadata);
  const given = normalizeDisplayName(meta.given_name);
  if (given) return given;
  const full = normalizeDisplayName(meta.full_name) || normalizeDisplayName(meta.name);
  return full ? normalizeDisplayName(full.split(/\s+/)[0]) : "";
}

export function getNameInitial(name: string | null | undefined): string {
  const normalized = normalizeDisplayName(name);
  if (!normalized) return "";
  return Array.from(normalized)[0].toLocaleUpperCase();
}

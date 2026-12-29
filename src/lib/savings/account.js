import { formatSavedDate, localDateInTimeZone } from "./dates.js";

const DEFAULT_LOCALE = "en-IN";
const DEFAULT_TIMEZONE = "UTC";

export const INACTIVE_EMPTY_ACCOUNT_MONTHS = 6;
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

export async function loadAccountDeletionStatus(client) {
  const { data, error } = await client.rpc("get_account_deletion_status");
  if (error) throw error;
  return {
    scheduled: data?.scheduled === true,
    purgeAfter: data?.purge_after ?? null,
  };
}

export function formatAccountDate(value, { timezone = DEFAULT_TIMEZONE, locale = DEFAULT_LOCALE } = {}) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatSavedDate(localDateInTimeZone(timezone, date), locale);
}

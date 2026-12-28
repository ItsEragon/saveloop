import { initialChallenge } from "../../config/savings.js";

const CHALLENGE_COLUMNS = [
  "id",
  "name",
  "currency",
  "currency_exponent",
  "timezone",
  "start_date",
  "end_date",
  "minimum_amount_minor",
  "increment_minor",
  "slot_count",
  "revision",
  "archived_at",
  "created_at",
].join(",");

const ENTRY_COLUMNS = "id, challenge_id, slot_number, amount_minor, saved_on, created_at";

function normalizeChallenge(row) {
  if (!row) return null;
  return {
    ...row,
    currency_exponent: Number(row.currency_exponent),
    minimum_amount_minor: Number(row.minimum_amount_minor),
    increment_minor: Number(row.increment_minor),
    slot_count: Number(row.slot_count),
    revision: Number(row.revision),
  };
}

function normalizeEntry(row) {
  return {
    ...row,
    slot_number: Number(row.slot_number),
    amount_minor: Number(row.amount_minor),
  };
}

function compareNewestFirst(a, b) {
  if (a.saved_on !== b.saved_on) return a.saved_on < b.saved_on ? 1 : -1;
  if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

export async function loadProfile(client, userId) {
  const { data, error } = await client
    .from("profiles")
    .select("id, display_name, preferred_currency, timezone, locale")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function loadInitialChallenge(client, userId) {
  const { data, error } = await client
    .from("challenges")
    .select(CHALLENGE_COLUMNS)
    .eq("user_id", userId)
    .eq("origin_key", initialChallenge.originKey)
    .maybeSingle();
  if (error) throw error;
  return normalizeChallenge(data);
}

export async function loadInitialChallengeWithEntries(client, userId) {
  const startedAt = performance.now();
  const { data, error } = await client
    .from("challenges")
    .select(`${CHALLENGE_COLUMNS}, savings_entries(${ENTRY_COLUMNS})`)
    .eq("user_id", userId)
    .eq("origin_key", initialChallenge.originKey)
    .maybeSingle();
  if (error) throw error;
  console.info(`[timing] challenge+entries query ${Math.round(performance.now() - startedAt)} ms`);
  if (!data) return { challenge: null, entries: [] };
  const { savings_entries: entryRows, ...challengeRow } = data;
  const entries = (entryRows ?? []).map(normalizeEntry).sort(compareNewestFirst);
  return { challenge: normalizeChallenge(challengeRow), entries };
}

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

export async function loadEntries(client, challengeId, slotCount) {
  const limit = Math.min(Math.max(Number.isInteger(slotCount) ? slotCount : 365, 1), 365);
  const { data, error } = await client
    .from("savings_entries")
    .select(ENTRY_COLUMNS)
    .eq("challenge_id", challengeId)
    .order("saved_on", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map(normalizeEntry);
}

export async function loadInitialChallengeWithEntries(client, userId) {
  const challenge = await loadInitialChallenge(client, userId);
  if (!challenge) return { challenge: null, entries: [] };
  const entries = await loadEntries(client, challenge.id, challenge.slot_count);
  return { challenge, entries };
}

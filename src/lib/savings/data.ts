import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Challenge, Profile, SavingsEntry } from "@/lib/types";

export const CHALLENGE_COLUMNS = [
  "id",
  "name",
  "template_key",
  "template_version",
  "currency",
  "currency_exponent",
  "timezone",
  "start_date",
  "end_date",
  "minimum_amount_minor",
  "increment_minor",
  "slot_count",
  "origin_key",
  "revision",
  "archived_at",
  "created_at",
].join(",");

const ENTRY_COLUMNS = "id, challenge_id, slot_number, amount_minor, saved_on, created_at";

export interface ChallengeWithEntries {
  challenge: Challenge | null;
  entries: SavingsEntry[];
}

type RawRow = Record<string, any>;

export function normalizeChallenge(row: RawRow | null | undefined): Challenge | null {
  if (!row) return null;
  return {
    ...row,
    template_version: Number(row.template_version ?? 1),
    currency_exponent: Number(row.currency_exponent),
    minimum_amount_minor: Number(row.minimum_amount_minor),
    increment_minor: Number(row.increment_minor),
    slot_count: Number(row.slot_count),
    revision: Number(row.revision),
  } as Challenge;
}

function normalizeEntry(row: RawRow): SavingsEntry {
  return {
    ...row,
    slot_number: Number(row.slot_number),
    amount_minor: Number(row.amount_minor),
  } as SavingsEntry;
}

function compareNewestFirst(a: SavingsEntry, b: SavingsEntry) {
  if (a.saved_on !== b.saved_on) return a.saved_on < b.saved_on ? 1 : -1;
  if ((a.created_at ?? "") !== (b.created_at ?? "")) {
    return (a.created_at ?? "") < (b.created_at ?? "") ? 1 : -1;
  }
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

export function unpackChallengeRow(data: RawRow | null | undefined): ChallengeWithEntries {
  if (!data) return { challenge: null, entries: [] };
  const { savings_entries: entryRows, ...challengeRow } = data;
  const entries = ((entryRows ?? []) as RawRow[]).map(normalizeEntry).sort(compareNewestFirst);
  return { challenge: normalizeChallenge(challengeRow), entries };
}

// Request-memoized: pages, layout and the account menu share one profile read.
export const loadProfile = cache(async (client: SupabaseClient, userId: string): Promise<Profile | null> => {
  const { data, error } = await client
    .from("profiles")
    .select("id, display_name, preferred_currency, timezone, locale, active_challenge_id")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
});

export async function loadChallenges(client: SupabaseClient, userId: string): Promise<Challenge[]> {
  const { data, error } = await client
    .from("challenges")
    .select(CHALLENGE_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as RawRow[])
    .map(normalizeChallenge)
    .filter((item): item is Challenge => item !== null);
}

export async function loadActiveChallenge(client: SupabaseClient, userId: string): Promise<Challenge | null> {
  const profile = await loadProfile(client, userId);
  if (!profile?.active_challenge_id) return null;
  const { data, error } = await client
    .from("challenges")
    .select(CHALLENGE_COLUMNS)
    .eq("user_id", userId)
    .eq("id", profile.active_challenge_id)
    .maybeSingle();
  if (error) throw error;
  return normalizeChallenge(data as RawRow | null);
}

export async function loadActiveChallengeWithEntries(
  client: SupabaseClient,
  userId: string,
  activeChallengeId?: string | null,
): Promise<ChallengeWithEntries> {
  let challengeId = activeChallengeId;
  if (challengeId === undefined) {
    const profile = await loadProfile(client, userId);
    challengeId = profile?.active_challenge_id ?? null;
  }
  if (!challengeId) return { challenge: null, entries: [] };
  const { data, error } = await client
    .from("challenges")
    .select(`${CHALLENGE_COLUMNS}, savings_entries(${ENTRY_COLUMNS})`)
    .eq("user_id", userId)
    .eq("id", challengeId)
    .maybeSingle();
  if (error) throw error;
  return unpackChallengeRow(data as RawRow | null);
}

export async function loadMilestoneAcknowledgements(
  client: SupabaseClient,
  challengeId: string,
): Promise<Set<string>> {
  const { data, error } = await client
    .from("milestone_acknowledgements")
    .select("milestone_key")
    .eq("challenge_id", challengeId);
  if (error) throw error;
  return new Set(((data ?? []) as Array<{ milestone_key: string }>).map((row) => row.milestone_key));
}

export async function loadChallengesWithEntries(
  client: SupabaseClient,
  userId: string,
): Promise<ChallengeWithEntries[]> {
  const { data, error } = await client
    .from("challenges")
    .select(`${CHALLENGE_COLUMNS}, savings_entries(${ENTRY_COLUMNS})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as RawRow[]).map(unpackChallengeRow);
}

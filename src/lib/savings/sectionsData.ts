import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAccountDeletionStatus, getGreetingName } from "@/lib/savings/account";
import {
  loadActiveChallengeWithEntries,
  loadChallenges,
  loadMilestoneAcknowledgements,
  loadProfile,
} from "@/lib/savings/data";
import type { Challenge, DashboardExtras, SectionsBootstrapData } from "@/lib/types";

export type SectionsBootstrapRaw = Omit<SectionsBootstrapData, "challenge"> & {
  challenge: Challenge | null;
};

export async function loadSectionsBootstrapData(
  client: SupabaseClient,
  userId: string,
  userMetadata: Record<string, unknown> | null,
): Promise<SectionsBootstrapRaw> {
  const profile = await loadProfile(client, userId);
  const loaded = await loadActiveChallengeWithEntries(
    client,
    userId,
    profile?.active_challenge_id ?? null,
  );
  return {
    greetingName: getGreetingName({ displayName: profile?.display_name, userMetadata }),
    challenge: loaded.challenge,
    entries: loaded.entries,
    updatedAt: Date.now(),
  };
}

// Loaded after Dashboard paints: Reports and History never need these queries.
export async function loadDashboardExtras(
  client: SupabaseClient,
  userId: string,
): Promise<DashboardExtras> {
  const [profile, deletion, challenges] = await Promise.all([
    loadProfile(client, userId),
    loadAccountDeletionStatus(client),
    loadChallenges(client, userId),
  ]);
  const challengeId = profile?.active_challenge_id ?? null;
  const acknowledged = challengeId
    ? await loadMilestoneAcknowledgements(client, challengeId)
    : new Set<string>();
  return {
    challenges,
    deletion,
    acknowledged: Array.from(acknowledged),
    updatedAt: Date.now(),
  };
}

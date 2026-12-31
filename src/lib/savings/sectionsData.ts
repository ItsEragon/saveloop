import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAccountDeletionStatus, getGreetingName } from "@/lib/savings/account";
import {
  loadActiveChallengeWithEntries,
  loadChallenges,
  loadMilestoneAcknowledgements,
  loadProfile,
} from "@/lib/savings/data";
import type { SectionsBootstrapData } from "@/lib/types";

export type SectionsBootstrapRaw = Omit<SectionsBootstrapData, "challenge"> & {
  challenge: SectionsBootstrapData["challenge"] | null;
};

export async function loadSectionsBootstrapData(
  client: SupabaseClient,
  userId: string,
  userMetadata: Record<string, unknown> | null,
): Promise<SectionsBootstrapRaw> {
  const [loaded, deletion, profile, challenges] = await Promise.all([
    loadActiveChallengeWithEntries(client, userId),
    loadAccountDeletionStatus(client),
    loadProfile(client, userId),
    loadChallenges(client, userId),
  ]);
  const acknowledged = loaded.challenge
    ? await loadMilestoneAcknowledgements(client, loaded.challenge.id)
    : new Set<string>();
  return {
    greetingName: getGreetingName({ displayName: profile?.display_name, userMetadata }),
    challenge: loaded.challenge,
    entries: loaded.entries,
    challenges,
    deletion,
    acknowledged: Array.from(acknowledged),
    updatedAt: Date.now(),
  };
}

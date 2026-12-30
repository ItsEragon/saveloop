import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { loadChallengesWithEntries, loadProfile } from "@/lib/savings/data";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import ChallengesView from "@/components/savings/ChallengesView";

async function Challenges() {
  const { client, userId } = await requirePageAccess();
  let profile;
  let items;
  try {
    [profile, items] = await Promise.all([
      loadProfile(client, userId),
      loadChallengesWithEntries(client, userId),
    ]);
  } catch {
    return <LoadError retryHref="/challenges" />;
  }

  return <ChallengesView items={items} activeId={profile?.active_challenge_id ?? null} />;
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="challenges" />
      <Suspense fallback={<AppSkeleton width="wide" variant="challenges" />}>
        <Challenges />
      </Suspense>
      <AppFooter width="wide" />
    </div>
  );
}

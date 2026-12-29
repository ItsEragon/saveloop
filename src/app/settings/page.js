import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { getAccountName, loadAccountDeletionStatus } from "@/lib/savings/account";
import { loadInitialChallenge, loadProfile } from "@/lib/savings/data";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import SettingsView from "@/components/settings/SettingsView";

async function Settings() {
  const { client, userId, email, userMetadata } = await requirePageAccess();
  let challenge;
  let profile;
  let deletion;
  try {
    [challenge, profile, deletion] = await Promise.all([
      loadInitialChallenge(client, userId),
      loadProfile(client, userId),
      loadAccountDeletionStatus(client),
    ]);
  } catch {
    return <LoadError retryHref="/settings" />;
  }

  return (
    <SettingsView
      challenge={challenge}
      profile={profile}
      deletion={deletion}
      email={email}
      googleName={getAccountName({ userMetadata })}
    />
  );
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="settings" />
      <Suspense fallback={<AppSkeleton width="wide" variant="settings" />}>
        <Settings />
      </Suspense>
      <AppFooter width="wide" />
    </div>
  );
}

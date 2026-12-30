import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { getAccountName, loadAccountDeletionStatus } from "@/lib/savings/account";
import { formatMoney, getCurrency, SUPPORTED_CURRENCIES } from "@/lib/savings/currency";
import { loadChallenges, loadProfile } from "@/lib/savings/data";
import type { AccountDeletionStatus } from "@/lib/savings/account";
import type { Challenge, Profile } from "@/lib/types";
import { getTimeZoneChoices } from "@/lib/savings/timezones";
import { initialChallenge } from "@/config/savings";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import SettingsView from "@/components/settings/SettingsView";

async function Settings() {
  const { client, userId, email, userMetadata } = await requirePageAccess();
  let profile: Profile | null;
  let deletion: AccountDeletionStatus;
  let challenges: Challenge[];
  try {
    [profile, deletion, challenges] = await Promise.all([
      loadProfile(client, userId),
      loadAccountDeletionStatus(client),
      loadChallenges(client, userId),
    ]);
  } catch {
    return <LoadError retryHref="/settings" />;
  }
  const challenge = challenges.find((item) => item.id === profile?.active_challenge_id)
    ?? challenges[0]
    ?? null;
  const timezone = profile?.timezone || initialChallenge.defaultTimezone;
  const currency = getCurrency(profile?.preferred_currency) && profile?.preferred_currency
    ? profile.preferred_currency
    : initialChallenge.defaultCurrency;
  const currencyChoices = SUPPORTED_CURRENCIES.map((option) => ({
    value: option.code,
    label: `${option.code} (${formatMoney(100, option.code)})`,
  }));

  return (
    <SettingsView
      challenge={challenge}
      profile={profile}
      deletion={deletion}
      email={email}
      googleName={getAccountName({ userMetadata })}
      defaults={{ currency, timezone }}
      currencyChoices={currencyChoices}
      timeZoneChoices={getTimeZoneChoices(timezone)}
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

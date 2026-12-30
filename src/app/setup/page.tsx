import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { initialChallenge } from "@/config/savings";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { loadChallenges, loadProfile } from "@/lib/savings/data";
import type { AccountDeletionStatus } from "@/lib/savings/account";
import type { Challenge, Profile } from "@/lib/types";
import { localDateInTimeZone } from "@/lib/savings/dates";
import { formatAccountDate, loadAccountDeletionStatus } from "@/lib/savings/account";
import { getCurrency, localeForCurrency } from "@/lib/savings/currency";
import { getTimeZoneChoices } from "@/lib/savings/timezones";
import AppHeader from "@/components/savings/AppHeader";
import AppFooter from "@/components/savings/AppFooter";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import SetupForm from "@/components/savings/SetupForm";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

async function Setup() {
  const { client, userId } = await requirePageAccess();
  let profile: Profile | null = null;
  let deletion: AccountDeletionStatus = { scheduled: false, purgeAfter: null };
  let challenges: Challenge[] = [];
  try {
    [profile, deletion, challenges] = await Promise.all([
      loadProfile(client, userId),
      loadAccountDeletionStatus(client),
      loadChallenges(client, userId),
    ]);
  } catch {
    return <LoadError retryHref="/setup" />;
  }
  if (challenges.length > 0) {
    redirect(profile?.active_challenge_id ? "/" : "/challenges");
  }

  const timezone = profile?.timezone || initialChallenge.defaultTimezone;
  const currency = getCurrency(profile?.preferred_currency) && profile?.preferred_currency
    ? profile.preferred_currency
    : initialChallenge.defaultCurrency;
  const today = localDateInTimeZone(timezone);
  const timeZoneChoices = getTimeZoneChoices(timezone);
  const purgeDate = deletion.scheduled
    ? formatAccountDate(deletion.purgeAfter, { timezone, locale: localeForCurrency(currency) })
    : null;

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-2 sm:px-6">
        {deletion.scheduled ? (
          <GlassSurface
            role="region"
            aria-labelledby="deletion-setup-heading"
            className="mb-5"
            contentClassName="p-5 sm:p-6"
          >
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">Scheduled deletion</p>
            <h2 id="deletion-setup-heading" className="mt-1 text-xl font-bold tracking-tight">
              Account scheduled for deletion
            </h2>
            <p className="mt-2 text-sm leading-relaxed opacity-75">
              Your account and data will be deleted on {purgeDate}. Signing in does not cancel deletion.
              Choose Keep my account to cancel and keep your progress.
            </p>
            <KeepAccountButton className="mt-4" />
          </GlassSurface>
        ) : null}
        <GlassSurface contentClassName="p-5 sm:p-8">
          <p className="text-sm font-semibold text-jade dark:text-mint">First challenge</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Set up your savings challenge
          </h1>
          <p className="mt-3 text-base leading-relaxed opacity-75">
            Choose a duration, then pick amounts in your currency. Save in any order, at your pace.
          </p>
          <SetupForm
            mode="initial"
            defaults={{
              name: "",
              templateKey: "",
              currency,
              timezone,
              startDate: today,
              today,
            }}
            timeZoneChoices={timeZoneChoices}
          />
        </GlassSurface>
        <div className="mt-6 flex justify-center">
          <GlassPill>
            <Link href="/settings#restore" className={glassPillButtonClass}>
              Restore from backup
            </Link>
          </GlassPill>
        </div>
    </main>
  );
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="setup" />
      <Suspense fallback={<AppSkeleton width="narrow" variant="setup" />}>
        <Setup />
      </Suspense>
      <AppFooter />
    </div>
  );
}

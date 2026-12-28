import { Suspense } from "react";
import { redirect } from "next/navigation";
import { initialChallenge } from "@/config/savings";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { loadInitialChallenge, loadProfile } from "@/lib/savings/data";
import { localDateInTimeZone } from "@/lib/savings/dates";
import { getCurrency } from "@/lib/savings/currency";
import { getTimeZoneChoices } from "@/lib/savings/timezones";
import AppHeader from "@/components/savings/AppHeader";
import AppFooter from "@/components/savings/AppFooter";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import SetupForm from "@/components/savings/SetupForm";

async function Setup() {
  const { client, userId } = await requirePageAccess();
  let challenge;
  let profile = null;
  try {
    challenge = await loadInitialChallenge(client, userId);
    if (!challenge) profile = await loadProfile(client, userId);
  } catch {
    return <LoadError retryHref="/app/setup" />;
  }
  if (challenge) redirect("/app");

  const timezone = profile?.timezone || initialChallenge.defaultTimezone;
  const currency = getCurrency(profile?.preferred_currency)
    ? profile.preferred_currency
    : initialChallenge.defaultCurrency;
  const today = localDateInTimeZone(timezone);
  const defaultStartDate = today <= initialChallenge.defaultStartDate
    ? initialChallenge.defaultStartDate
    : today;
  const timeZoneChoices = getTimeZoneChoices(timezone);

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-2 sm:px-6">
        <div className="rounded-3xl border border-deep-teal/10 bg-white p-5 shadow-sm sm:p-8 dark:border-white/10 dark:bg-white/5">
          <p className="text-sm font-semibold text-jade dark:text-mint">First challenge</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Set up your savings challenge
          </h1>
          <p className="mt-3 text-base leading-relaxed opacity-75">
            Pick 365 amounts in your currency. Save in any order, at your pace.
          </p>
          <SetupForm
            defaults={{
              name: initialChallenge.defaultName,
              currency,
              timezone,
              startDate: defaultStartDate,
            }}
            timeZoneChoices={timeZoneChoices}
          />
        </div>
    </main>
  );
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="min-h-dvh bg-jade/5 text-deep-teal dark:bg-deep-teal dark:text-white">
      <AppHeader active="setup" />
      <Suspense fallback={<AppSkeleton width="narrow" variant="setup" />}>
        <Setup />
      </Suspense>
      <AppFooter width="narrow" />
    </div>
  );
}

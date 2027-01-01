import dynamic from "next/dynamic";
import { formatAccountDate } from "@/lib/savings/account";
import { localeForCurrency } from "@/lib/savings/currency";
import type { AccountDeletionStatus } from "@/lib/savings/account";
import type { Challenge, Profile } from "@/lib/types";
import type { GlassSelectOption as SearchableOption } from "@/components/ui/GlassSelectField";
import DeleteAccountButton from "@/components/settings/DeleteAccountButton";
import DisplayNameForm from "@/components/settings/DisplayNameForm";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import PreferencesForm from "@/components/settings/PreferencesForm";
import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";

const GlassAppearanceControl = dynamic(() => import("@/components/settings/GlassAppearanceControl"), {
  loading: () => <div aria-hidden="true" className="mt-5 h-48 rounded-inset bg-deep-teal/[0.045] dark:bg-white/[0.055]" />,
});
const RestoreBackupForm = dynamic(() => import("@/components/settings/RestoreBackupForm"), {
  loading: () => <div aria-hidden="true" className="mt-4 h-40 rounded-inset bg-deep-teal/[0.045] dark:bg-white/[0.055]" />,
});

const muted = "text-sm leading-relaxed text-muted dark:text-muted-dark";

interface SettingsViewProps {
  challenge: Challenge | null;
  profile: Profile | null;
  deletion?: AccountDeletionStatus;
  email?: string | null;
  googleName?: string;
  defaults?: { currency: string; timezone: string };
  currencyChoices?: SearchableOption[];
  timeZoneChoices?: SearchableOption[];
}

export default function SettingsView({
  challenge,
  profile,
  deletion = { scheduled: false, purgeAfter: null },
  email = "",
  googleName = "",
  defaults = { currency: "INR", timezone: "Asia/Kolkata" },
  currencyChoices = [],
  timeZoneChoices = [],
}: SettingsViewProps) {
  const timezone = challenge?.timezone ?? profile?.timezone ?? "UTC";
  const locale = challenge ? localeForCurrency(challenge.currency) : "en-IN";
  const purgeDate = deletion.scheduled
    ? formatAccountDate(deletion.purgeAfter, { timezone, locale })
    : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Account settings</h1>
      </section>

      {deletion.scheduled ? (
        <AppCard
          role="region"
          aria-labelledby="deletion-scheduled-heading"
          className="mt-6"
          contentClassName="p-5 sm:p-6"
        >
          <h2 id="deletion-scheduled-heading" className="text-xl font-medium tracking-tight">
            Account scheduled for deletion
          </h2>
          <p className={`mt-2 ${muted}`}>
            Your data will be deleted on {purgeDate}. Signing in does not cancel deletion. Choose{" "}
            <span className="font-medium">Keep my account</span> to cancel and keep your progress.
          </p>
          <KeepAccountButton className="mt-4" />
        </AppCard>
      ) : null}

      <AppCard
        role="region"
        aria-labelledby="profile-heading"
        className="mt-6"
        contentClassName="p-5 sm:p-6"
      >
        <h2 id="profile-heading" className="text-xl font-medium tracking-tight">
          Profile
        </h2>
        <p className={`mt-2 ${muted}`}>
          Signed in as{" "}
          <span className="font-medium break-all text-deep-teal dark:text-white">
            {email || "your Google account"}
          </span>
          .
        </p>
        <DisplayNameForm initialName={profile?.display_name ?? ""} googleName={googleName} />
        <div className="mt-6 border-t border-deep-teal/10 pt-5 dark:border-white/10">
          <h3 className="text-base font-medium">Challenge defaults</h3>
          <PreferencesForm
            currency={defaults.currency}
            timezone={defaults.timezone}
            currencyChoices={currencyChoices}
            timeZoneChoices={timeZoneChoices}
          />
        </div>
      </AppCard>

      <section aria-labelledby="appearance-heading" className="appearance-panel mt-6 p-5 sm:p-6">
        <h2 id="appearance-heading" className="text-xl font-medium tracking-tight">
          Appearance
        </h2>
        <GlassAppearanceControl />
      </section>

      <AppCard
        role="region"
        aria-labelledby="data-heading"
        className="mt-6"
        contentClassName="p-5 sm:p-6"
      >
        <h2 id="data-heading" className="text-xl font-medium tracking-tight">
          Data and account
        </h2>

        <section aria-labelledby="backup-heading" className="mt-5">
          <h3 id="backup-heading" className="text-base font-medium">Backup</h3>
          <p className={`mt-1 ${muted}`}>
            Download your profile and every challenge as a JSON file.
          </p>
          {challenge ? (
            <div className="mt-4">
              <Button href="/settings/export" download>
                Download backup
              </Button>
            </div>
          ) : (
            <p className={`mt-2 ${muted}`}>Create a challenge first to download a backup.</p>
          )}
        </section>

        <section
          id="restore"
          aria-labelledby="restore-heading"
          className="mt-5 border-t border-deep-teal/10 pt-5 dark:border-white/10"
        >
          <h3 id="restore-heading" className="text-base font-medium">Restore from backup</h3>
          <p className={`mt-1 ${muted}`}>
            Restore a SaveLoop JSON backup into an empty account. Existing data is never overwritten.
          </p>
          {challenge ? (
            <p className={`mt-2 ${muted}`}>
              Your account already has challenges, so restore is unavailable.
            </p>
          ) : (
            <RestoreBackupForm />
          )}
        </section>

        <section
          aria-labelledby="delete-heading"
          className="mt-5 border-t border-deep-teal/10 pt-5 dark:border-white/10"
        >
          <h3 id="delete-heading" className="text-base font-medium text-red-700 dark:text-red-300">
            Delete account
          </h3>
          <p className={`mt-1 ${muted}`}>
            Request deletion with a 30-day grace period. Sign in again and choose{" "}
            <span className="font-medium">Keep my account</span> to cancel. After 30 days your account
            and saved entries are permanently deleted. Empty accounts with no challenge are removed after
            6 months without signing in.
          </p>
          {deletion.scheduled ? (
            <p className="mt-4 rounded-inset bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
              Deletion is scheduled for {purgeDate}.
            </p>
          ) : (
            <div className="mt-4">
              <DeleteAccountButton />
            </div>
          )}
        </section>
      </AppCard>

      <Button href={challenge ? "/" : "/setup"} className="mt-8">
        {challenge ? "Back to dashboard" : "Go to setup"}
      </Button>
    </main>
  );
}

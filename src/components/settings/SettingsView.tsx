import Link from "next/link";
import { formatAccountDate } from "@/lib/savings/account";
import { localeForCurrency } from "@/lib/savings/currency";
import type { AccountDeletionStatus } from "@/lib/savings/account";
import type { Challenge, Profile } from "@/lib/types";
import type { SearchableOption } from "@/components/ui/SearchableSelect";
import DeleteAccountButton from "@/components/settings/DeleteAccountButton";
import DisplayNameForm from "@/components/settings/DisplayNameForm";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import GlassAppearanceControl from "@/components/settings/GlassAppearanceControl";
import PreferencesForm from "@/components/settings/PreferencesForm";
import RestoreBackupForm from "@/components/settings/RestoreBackupForm";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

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
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Account settings</h1>
      </section>

      {deletion.scheduled ? (
        <GlassSurface
          role="region"
          aria-labelledby="deletion-scheduled-heading"
          className="mt-6"
          contentClassName="p-5 sm:p-6"
        >
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">Scheduled deletion</p>
          <h2 id="deletion-scheduled-heading" className="mt-1 text-xl font-bold tracking-tight">
            Account scheduled for deletion
          </h2>
          <p className={`mt-2 ${muted}`}>
            Your data will be deleted on {purgeDate}. Signing in does not cancel deletion. Choose{" "}
            <span className="font-semibold">Keep my account</span> to cancel and keep your progress.
          </p>
          <KeepAccountButton className="mt-4" />
        </GlassSurface>
      ) : null}

      <GlassSurface
        role="region"
        aria-labelledby="profile-heading"
        className="mt-6"
        contentClassName="p-5 sm:p-6"
      >
        <h2 id="profile-heading" className="text-xl font-bold tracking-tight">
          Profile
        </h2>
        <p className={`mt-2 ${muted}`}>
          Signed in as{" "}
          <span className="font-semibold break-all text-deep-teal dark:text-white">
            {email || "your Google account"}
          </span>
          .
        </p>
        <DisplayNameForm initialName={profile?.display_name ?? ""} googleName={googleName} />
        <div className="mt-6 border-t border-deep-teal/10 pt-5 dark:border-white/10">
          <h3 className="text-base font-bold">Challenge defaults</h3>
          <PreferencesForm
            currency={defaults.currency}
            timezone={defaults.timezone}
            currencyChoices={currencyChoices}
            timeZoneChoices={timeZoneChoices}
          />
        </div>
        <div className="mt-6 border-t border-deep-teal/10 pt-5 dark:border-white/10">
          <h3 className="text-base font-bold">Appearance</h3>
          <GlassAppearanceControl />
        </div>
      </GlassSurface>

      <GlassSurface
        role="region"
        aria-labelledby="data-heading"
        className="mt-5"
        contentClassName="p-5 sm:p-6"
      >
        <h2 id="data-heading" className="text-xl font-bold tracking-tight">
          Data and account
        </h2>

        <section aria-labelledby="backup-heading" className="mt-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 id="backup-heading" className="text-base font-bold">Backup</h3>
              <p className={`mt-1 ${muted}`}>
                Download your profile and every challenge as a JSON file.
              </p>
            </div>
            {challenge ? (
              <GlassPill className="shrink-0 self-start sm:self-auto">
                <a href="/settings/export" download className={glassPillButtonClass}>
                  Download backup
                </a>
              </GlassPill>
            ) : null}
          </div>
          {!challenge ? (
            <p className={`mt-2 ${muted}`}>Create a challenge first to download a backup.</p>
          ) : null}
        </section>

        <section
          id="restore"
          aria-labelledby="restore-heading"
          className="mt-5 border-t border-deep-teal/10 pt-5 dark:border-white/10"
        >
          <h3 id="restore-heading" className="text-base font-bold">Restore from backup</h3>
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
          <h3 id="delete-heading" className="text-base font-bold text-red-700 dark:text-red-300">
            Delete account
          </h3>
          <p className={`mt-1 ${muted}`}>
            Request deletion with a 30-day grace period. Sign in again and choose{" "}
            <span className="font-semibold">Keep my account</span> to cancel. After 30 days your account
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
      </GlassSurface>

      <GlassPill className="mt-8">
        <Link href={challenge ? "/" : "/setup"} className={glassPillButtonClass}>
          {challenge ? "Back to dashboard" : "Go to setup"}
        </Link>
      </GlassPill>
    </main>
  );
}

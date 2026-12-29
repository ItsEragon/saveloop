import Link from "next/link";
import { formatAccountDate } from "@/lib/savings/account";
import { localeForCurrency } from "@/lib/savings/currency";
import DeleteAccountButton from "@/components/settings/DeleteAccountButton";
import DisplayNameForm from "@/components/settings/DisplayNameForm";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import RestoreBackupForm from "@/components/settings/RestoreBackupForm";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

export default function SettingsView({
  challenge,
  profile,
  deletion = { scheduled: false, purgeAfter: null },
  email = "",
  googleName = "",
}) {
  const timezone = challenge?.timezone ?? profile?.timezone ?? "UTC";
  const locale = challenge ? localeForCurrency(challenge.currency) : "en-IN";
  const purgeDate = deletion.scheduled
    ? formatAccountDate(deletion.purgeAfter, { timezone, locale })
    : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2">
        <p className="text-sm font-semibold text-jade dark:text-mint">Account</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Account settings</h1>
        <p className="mt-2 text-sm opacity-70">
          Update your profile, download a backup, restore a challenge, or delete your account.
        </p>
      </section>

      {deletion.scheduled ? (
        <GlassSurface
          role="region"
          aria-labelledby="deletion-scheduled-heading"
          className="mt-6"
          contentClassName="p-5 sm:p-6"
        >
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">Scheduled deletion</p>
          <h2 id="deletion-scheduled-heading" className="mt-1 text-2xl font-bold tracking-tight">
            Account scheduled for deletion
          </h2>
          <p className="mt-2 text-sm leading-relaxed opacity-75">
            Your data will be deleted on {purgeDate}. Signing in does not cancel deletion. Choose{" "}
            <span className="font-semibold">Keep my account</span> to cancel and keep your progress.
          </p>
          <KeepAccountButton className="mt-4" />
        </GlassSurface>
      ) : null}

      <GlassSurface
        role="region"
        aria-labelledby="profile-heading"
        className="mt-5"
        contentClassName="p-5 sm:p-6"
      >
        <p className="text-sm font-semibold text-jade dark:text-mint">Profile</p>
        <h2 id="profile-heading" className="mt-1 text-2xl font-bold tracking-tight">
          Your account
        </h2>
        <p className="mt-2 text-sm leading-relaxed opacity-75">
          Signed in as <span className="font-semibold break-all">{email || "your Google account"}</span>.
          Your display name appears in the account menu and dashboard greeting.
        </p>
        <DisplayNameForm initialName={profile?.display_name ?? ""} googleName={googleName} />
      </GlassSurface>

      <GlassSurface
        role="region"
        aria-labelledby="backup-heading"
        className="mt-5"
        contentClassName="p-5 sm:p-6"
      >
        <p className="text-sm font-semibold text-jade dark:text-mint">Backup</p>
        <h2 id="backup-heading" className="mt-1 text-2xl font-bold tracking-tight">
          Download your data
        </h2>
        <p className="mt-2 text-sm leading-relaxed opacity-75">
          Save a JSON backup of your profile, all challenges and entries. Restoring keeps each
          entry&apos;s original saving date.
        </p>
        {challenge ? (
          <div className="mt-4">
            <GlassPill>
              <a href="/settings/export" download className={glassPillButtonClass}>
                Download backup
              </a>
            </GlassPill>
          </div>
        ) : (
          <p className="mt-4 rounded-inset bg-jade/5 p-4 text-sm leading-relaxed opacity-80 dark:bg-white/5">
            Create a challenge first to download a backup.
          </p>
        )}
      </GlassSurface>

      <div id="restore">
        <GlassSurface
          role="region"
          aria-labelledby="restore-heading"
          className="mt-5"
          contentClassName="p-5 sm:p-6"
        >
          <p className="text-sm font-semibold text-jade dark:text-mint">Restore</p>
          <h2 id="restore-heading" className="mt-1 text-2xl font-bold tracking-tight">
            Restore from backup
          </h2>
          <p className="mt-2 text-sm leading-relaxed opacity-75">
            Restore a SaveLoop JSON backup into this account. Restore only works when your account has no
            challenges, and existing data is never overwritten.
          </p>
          {challenge ? (
            <p className="mt-4 rounded-inset bg-jade/5 p-4 text-sm leading-relaxed opacity-80 dark:bg-white/5">
              Your account already has challenges. Restore only works on an empty account.
            </p>
          ) : (
            <RestoreBackupForm />
          )}
        </GlassSurface>
      </div>

      <GlassSurface
        role="region"
        aria-labelledby="delete-heading"
        className="mt-5"
        contentClassName="p-5 sm:p-6"
      >
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">Delete account</p>
        <h2 id="delete-heading" className="mt-1 text-2xl font-bold tracking-tight">
          Delete your account
        </h2>
        <p className="mt-2 text-sm leading-relaxed opacity-75">
          Request deletion and keep your data for 30 days. Sign in again during that time and choose{" "}
          <span className="font-semibold">Keep my account</span> to cancel. After 30 days your account and
          all saved entries are permanently deleted. Empty accounts with no challenge are removed after 6
          months without signing in.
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
      </GlassSurface>

      <GlassPill className="mt-6">
        <Link href={challenge ? "/" : "/setup"} className={glassPillButtonClass}>
          {challenge ? "Back to dashboard" : "Go to setup"}
        </Link>
      </GlassPill>
    </main>
  );
}

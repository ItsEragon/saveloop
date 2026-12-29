import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { nextChallengeTemplate } from "@/config/challenges";
import { requirePageAccess } from "@/lib/auth/session";
import { loadActiveChallengeWithEntries, loadProfile } from "@/lib/savings/data";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import {
  challengeStatusCode,
  formatPercent,
  summarizeChallenge,
} from "@/lib/savings/calculations";
import { formatSavedDate, localDateInTimeZone } from "@/lib/savings/dates";
import { formatAccountDate, getGreetingName, loadAccountDeletionStatus } from "@/lib/savings/account";
import AppHeader from "@/components/savings/AppHeader";
import AppFooter from "@/components/savings/AppFooter";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import ExtendChallengeButton from "@/components/savings/ExtendChallengeButton";
import ResetChallengeButton from "@/components/savings/ResetChallengeButton";
import SavingsGrid from "@/components/savings/SavingsGrid";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import WelcomeScreen from "@/components/WelcomeScreen";

const statusLabels = {
  active: "Active",
  upcoming: "Upcoming",
  "past-due": "Past due",
  completed: "Completed",
  archived: "Archived",
};

async function Dashboard() {
  const { client, userId, email, userMetadata } = await requirePageAccess();
  let challenge;
  let entries;
  let deletion;
  let profile;
  try {
    const [loaded, deletionStatus, profileRow] = await Promise.all([
      loadActiveChallengeWithEntries(client, userId),
      loadAccountDeletionStatus(client),
      loadProfile(client, userId),
    ]);
    challenge = loaded.challenge;
    entries = loaded.entries;
    deletion = deletionStatus;
    profile = profileRow;
  } catch {
    return <LoadError retryHref="/" />;
  }
  if (!challenge) redirect("/setup");

  const greetingName = getGreetingName({ displayName: profile?.display_name, userMetadata });
  const summary = summarizeChallenge(challenge, entries);
  const today = localDateInTimeZone(challenge.timezone);
  const statusCode = challengeStatusCode(challenge, today, summary.completedSlots);
  const locale = localeForCurrency(challenge.currency);
  const purgeDate = deletion.scheduled
    ? formatAccountDate(deletion.purgeAfter, { timezone: challenge.timezone, locale })
    : null;
  const canSave = !challenge.archived_at
    && today >= challenge.start_date
    && summary.completedSlots < challenge.slot_count;
  const nextTemplate = nextChallengeTemplate(challenge.template_key);
  const canExtend = Boolean(nextTemplate) && !challenge.archived_at && today <= challenge.end_date;
  const statusLabel = statusCode === "upcoming"
    ? `Starts ${formatSavedDate(challenge.start_date, locale)}`
    : statusLabels[statusCode];

  let callout = null;
  if (statusCode === "upcoming") {
    callout = `Saving opens on ${formatSavedDate(challenge.start_date, locale)}. You can browse the slots now.`;
  } else if (statusCode === "past-due") {
    callout = "The planned end date has passed. You can still complete the remaining slots.";
  } else if (statusCode === "completed") {
    callout = "Every slot is saved. Undo an entry if you need to correct it.";
  } else if (statusCode === "archived") {
    callout = "This challenge is archived, so it is read-only.";
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-jade dark:text-mint">
            {greetingName ? `Welcome back, ${greetingName}` : "Savings challenge"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{challenge.name}</h1>
          <p className="mt-2 text-sm opacity-70">
            {formatSavedDate(challenge.start_date, locale)} – {formatSavedDate(challenge.end_date, locale)} · {challenge.timezone}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-9 items-center rounded-pill border border-jade/20 bg-white px-4 text-sm font-semibold text-deep-teal dark:border-mint/20 dark:bg-white/5 dark:text-white">
            {statusLabel}
          </span>
          {canExtend ? (
            <ExtendChallengeButton
              challenge={challenge}
              nextTemplate={nextTemplate}
            />
          ) : null}
        </div>
      </section>

      {deletion.scheduled ? (
        <GlassSurface
          role="region"
          aria-labelledby="deletion-notice-heading"
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-5"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">Scheduled deletion</p>
            <h2 id="deletion-notice-heading" className="mt-1 text-base font-bold">
              Account scheduled for deletion
            </h2>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              Your account and data will be deleted on {purgeDate}. Signing in does not cancel deletion.
              Keep your account to remove the scheduled deletion.
            </p>
          </div>
          <KeepAccountButton />
        </GlassSurface>
      ) : null}

      <GlassSurface
        role="region"
        aria-labelledby="summary-heading"
        className="mt-6"
        contentClassName="p-5 sm:p-6"
      >
        <h2 id="summary-heading" className="sr-only">Progress summary</h2>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm opacity-70">Saved so far</p>
            <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
              {formatMoney(summary.totalSavedMinor, challenge.currency)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-70">Target</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(summary.targetMinor, challenge.currency)}</p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-label="Savings progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(summary.percent)}
          aria-valuetext={formatPercent(summary.percent)}
          className="mt-5 h-3 overflow-hidden rounded-pill bg-deep-teal/10 dark:bg-white/10"
        >
          <div
            className="h-full w-full origin-left rounded-pill bg-jade transition-transform duration-500 ease-[var(--ease-ios)] motion-reduce:transition-none dark:bg-mint"
            style={{ transform: `scaleX(${summary.percent / 100})` }}
          />
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["Progress", formatPercent(summary.percent)],
            ["Slots completed", `${summary.completedSlots} / ${challenge.slot_count}`],
            ["Slots left", String(summary.remainingSlots)],
            ["Amount left", formatMoney(summary.remainingMinor, challenge.currency)],
          ].map(([label, value]) => (
            <div key={label} className="text-center">
              <dt className="text-xs font-medium opacity-65">{label}</dt>
              <dd className="mt-1 text-base font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </GlassSurface>

      {callout ? (
        <GlassSurface
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-5"
          contentClassName="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm leading-relaxed"
        >
          <span className="min-w-0 flex-1 basis-64">{callout}</span>
          {statusCode === "completed" || statusCode === "past-due" ? (
            <GlassPill>
              <Link href="/challenges/new" className={glassPillButtonClass}>
                Start another challenge
              </Link>
            </GlassPill>
          ) : null}
        </GlassSurface>
      ) : null}

      <SavingsGrid challenge={challenge} entries={entries} canSave={canSave} />

      {summary.completedSlots === 0 ? (
        <GlassSurface
          role="region"
          aria-labelledby="reset-heading"
          blur={2}
          refraction={60}
          bezel={16}
          frost={0.42}
          className="mt-8"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div>
            <h2 id="reset-heading" className="text-base font-bold">Done with this empty challenge?</h2>
            <p className="mt-1 text-sm leading-relaxed opacity-70">
              No savings recorded yet. You can delete this empty challenge and start another.
            </p>
          </div>
          <ResetChallengeButton
            challengeId={challenge.id}
            expectedRevision={challenge.revision}
            triggerLabel="Delete empty challenge"
          />
        </GlassSurface>
      ) : null}

      <p className="mt-10 text-center text-xs leading-relaxed opacity-60">
        Signed in as {email ?? "your Google account"} · {challenge.currency} · {challenge.timezone}
      </p>
    </main>
  );
}

export default function Page() {
  if (!isAuthEnabled()) return <WelcomeScreen />;
  return (
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="app" />
      <Suspense fallback={<AppSkeleton width="wide" variant="dashboard" />}>
        <Dashboard />
      </Suspense>
      <AppFooter width="wide" />
    </div>
  );
}

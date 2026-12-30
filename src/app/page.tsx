import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { nextChallengeTemplate, shouldShowHomeExtend } from "@/config/challenges";
import { requirePageAccess } from "@/lib/auth/session";
import {
  loadActiveChallengeWithEntries,
  loadChallenges,
  loadMilestoneAcknowledgements,
  loadProfile,
} from "@/lib/savings/data";
import { localeForCurrency } from "@/lib/savings/currency";
import { challengeStatusCode, summarizeChallenge } from "@/lib/savings/calculations";
import { findNewMilestones, summarizeMilestones } from "@/lib/savings/milestones";
import { formatSavedDate, localDateInTimeZone } from "@/lib/savings/dates";
import { formatAccountDate, getGreetingName, loadAccountDeletionStatus } from "@/lib/savings/account";
import AppHeader from "@/components/savings/AppHeader";
import AppFooter from "@/components/savings/AppFooter";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import ChallengeSummaryCard from "@/components/savings/ChallengeSummaryCard";
import CompletionSummaryCard from "@/components/savings/CompletionSummaryCard";
import ExtendChallengeButton from "@/components/savings/ExtendChallengeButton";
import MilestoneCelebration from "@/components/savings/MilestoneCelebration";
import ResetChallengeButton from "@/components/savings/ResetChallengeButton";
import SavingsGrid from "@/components/savings/SavingsGrid";
import SetActiveChallengeButton from "@/components/savings/SetActiveChallengeButton";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import TemplateBadge from "@/components/ui/TemplateBadge";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import WelcomeScreen from "@/components/WelcomeScreen";

const statusLabels = {
  active: "In progress",
  upcoming: "Upcoming",
  "past-due": "Past due",
  completed: "Completed",
  archived: "Archived",
};

async function Dashboard() {
  const { client, userId, userMetadata } = await requirePageAccess();
  let challenge;
  let entries;
  let deletion;
  let profile;
  let challenges;
  try {
    const [loaded, deletionStatus, profileRow, challengeList] = await Promise.all([
      loadActiveChallengeWithEntries(client, userId),
      loadAccountDeletionStatus(client),
      loadProfile(client, userId),
      loadChallenges(client, userId),
    ]);
    challenge = loaded.challenge;
    entries = loaded.entries;
    deletion = deletionStatus;
    profile = profileRow;
    challenges = challengeList;
  } catch {
    return <LoadError retryHref="/" />;
  }
  if (!challenge) redirect("/setup");

  let acknowledged;
  try {
    acknowledged = await loadMilestoneAcknowledgements(client, challenge.id);
  } catch {
    return <LoadError retryHref="/" />;
  }
  const milestones = summarizeMilestones({ challenge, entries });
  const newMilestones = findNewMilestones(milestones, acknowledged);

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
  const showHomeExtend = shouldShowHomeExtend({
    challenge,
    progressPercent: summary.percent,
    today,
  });
  const statusLabel = statusCode === "upcoming"
    ? `Starts ${formatSavedDate(challenge.start_date, locale)}`
    : statusLabels[statusCode];
  const showStatusPill = statusCode !== "active";
  const startedScheduled = challenges.find((item) => {
    if (item.id === challenge.id || item.archived_at) return false;
    const itemToday = localDateInTimeZone(item.timezone);
    return item.start_date <= itemToday && itemToday <= item.end_date;
  });
  const showStartedPrompt = Boolean(startedScheduled)
    && (statusCode === "completed" || statusCode === "past-due");

  let callout: string | null = null;
  if (statusCode === "upcoming") {
    callout = `Saving opens on ${formatSavedDate(challenge.start_date, locale)}. You can browse the slots now.`;
  } else if (statusCode === "past-due") {
    callout = "The planned end date has passed. You can still complete the remaining slots.";
  } else if (statusCode === "archived") {
    callout = "This challenge is archived, so it is read-only.";
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2">
        <div className="flex items-start justify-between gap-3 sm:hidden">
          <p className="min-w-0 text-sm font-medium text-muted dark:text-muted-dark">
            {greetingName ? `Welcome back, ${greetingName}` : "Savings challenge"}
          </p>
          {showStatusPill || showHomeExtend ? (
            <div className="flex shrink-0 items-center gap-2">
              {showStatusPill ? (
                <span className="inline-flex min-h-9 items-center rounded-pill border border-jade/20 bg-white px-4 text-sm font-semibold text-deep-teal dark:border-mint/20 dark:bg-white/5 dark:text-white">
                  {statusLabel}
                </span>
              ) : null}
              {showHomeExtend ? (
                <ExtendChallengeButton
                  challenge={challenge}
                  nextTemplate={nextTemplate}
                />
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="hidden text-sm font-medium text-muted sm:block dark:text-muted-dark">
              {greetingName ? `Welcome back, ${greetingName}` : "Savings challenge"}
            </p>
            <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{challenge.name}</h1>
            <p className="mt-1.5 text-sm text-muted dark:text-muted-dark">
              {formatSavedDate(challenge.start_date, locale)} – {formatSavedDate(challenge.end_date, locale)}
            </p>
            <div className="mt-3.5">
              <TemplateBadge templateKey={challenge.template_key} />
            </div>
          </div>
          {showStatusPill || showHomeExtend ? (
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              {showStatusPill ? (
                <span className="inline-flex min-h-9 items-center rounded-pill border border-jade/20 bg-white px-4 text-sm font-semibold text-deep-teal dark:border-mint/20 dark:bg-white/5 dark:text-white">
                  {statusLabel}
                </span>
              ) : null}
              {showHomeExtend ? (
                <ExtendChallengeButton
                  challenge={challenge}
                  nextTemplate={nextTemplate}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <MilestoneCelebration
        key={newMilestones.map((milestone) => milestone.id).join(",") || "none"}
        challengeId={challenge.id}
        milestones={newMilestones}
      />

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

      {showStartedPrompt ? (
        <GlassSurface
          role="region"
          aria-labelledby="scheduled-started-heading"
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-5"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold text-jade dark:text-mint">Scheduled challenge started</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <TemplateBadge templateKey={startedScheduled.template_key} />
              <h2 id="scheduled-started-heading" className="text-base font-bold">
                {startedScheduled.name} is ready
              </h2>
            </div>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              Your scheduled challenge has started. Make it active to show it on the dashboard.
            </p>
          </div>
          <SetActiveChallengeButton challengeId={startedScheduled.id} label="Make active" />
        </GlassSurface>
      ) : null}

      {statusCode === "completed" ? (
        <CompletionSummaryCard
          challenge={challenge}
          entries={entries}
          summary={summary}
          today={today}
        />
      ) : (
        <ChallengeSummaryCard
          challenge={challenge}
          entries={entries}
          summary={summary}
          today={today}
          milestones={milestones}
        />
      )}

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
          {statusCode === "past-due" ? (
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

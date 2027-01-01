"use client";

import AppViewTransition from "@/components/ui/AppViewTransition";
import dynamic from "next/dynamic";
import { nextChallengeTemplate, shouldShowHomeExtend } from "@/config/challenges";
import { localeForCurrency } from "@/lib/savings/currency";
import { challengeStatusCode, summarizeChallenge } from "@/lib/savings/calculations";
import { findNewMilestones, summarizeMilestones } from "@/lib/savings/milestones";
import { formatSavedDate, localDateInTimeZone } from "@/lib/savings/dates";
import { formatAccountDate } from "@/lib/savings/account";
import ChallengeSummaryCard from "@/components/savings/ChallengeSummaryCard";
import CompletionSummaryCard from "@/components/savings/CompletionSummaryCard";
import ExtendChallengeButton from "@/components/savings/ExtendChallengeButton";
import ResetChallengeButton from "@/components/savings/ResetChallengeButton";
import SavingsGrid from "@/components/savings/SavingsGrid";

const MilestoneCelebration = dynamic(() => import("@/components/savings/MilestoneCelebration"), {
  ssr: false,
});
import SetActiveChallengeButton from "@/components/savings/SetActiveChallengeButton";
import KeepAccountButton from "@/components/settings/KeepAccountButton";
import { useSavingsBootstrap, useDashboardExtras } from "@/components/savings/SavingsProvider";
import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";
import TemplateBadge from "@/components/ui/TemplateBadge";

const statusLabels = {
  active: "In progress",
  upcoming: "Upcoming",
  "past-due": "Past due",
  completed: "Completed",
  archived: "Archived",
};

export default function DashboardView() {
  const { challenge, entries, greetingName } = useSavingsBootstrap();
  const { challenges, deletion, acknowledged, ready: extrasReady } = useDashboardExtras();
  const acknowledgedSet = new Set(acknowledged);
  const milestones = summarizeMilestones({ challenge, entries });
  const newMilestones = findNewMilestones(milestones, acknowledgedSet);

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
    <AppViewTransition
      enter={{ "section-tab": "vt-in", default: "none" }}
      exit={{ "section-tab": "vt-out", default: "none" }}
      default="none"
    >
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2">
        <div className="flex items-start justify-between gap-3 sm:hidden">
          <p className="min-w-0 text-sm font-medium text-muted dark:text-muted-dark">
            {greetingName ? `Welcome back, ${greetingName}` : "Savings challenge"}
          </p>
          {showStatusPill || showHomeExtend ? (
            <div className="flex shrink-0 items-center gap-2">
              {showStatusPill ? (
                <span className="inline-flex min-h-9 items-center rounded-pill border border-deep-teal/10 bg-white px-4 text-sm font-medium text-deep-teal dark:border-white/10 dark:bg-white/5 dark:text-white">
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
            <h1 className="mt-1 text-3xl leading-tight font-medium tracking-tight sm:text-4xl">{challenge.name}</h1>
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
                <span className="inline-flex min-h-9 items-center rounded-pill border border-deep-teal/10 bg-white px-4 text-sm font-medium text-deep-teal dark:border-white/10 dark:bg-white/5 dark:text-white">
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

      {extrasReady && newMilestones.length > 0 ? (
        <MilestoneCelebration
          key={newMilestones.map((milestone) => milestone.id).join(",")}
          challengeId={challenge.id}
          milestones={newMilestones}
        />
      ) : null}

      {deletion.scheduled ? (
        <AppCard
          role="region"
          aria-labelledby="deletion-notice-heading"
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-6"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <h2 id="deletion-notice-heading" className="text-base font-medium">
              Account scheduled for deletion
            </h2>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              Your account and data will be deleted on {purgeDate}. Signing in does not cancel deletion.
              Keep your account to remove the scheduled deletion.
            </p>
          </div>
          <KeepAccountButton />
        </AppCard>
      ) : null}

      {showStartedPrompt && startedScheduled ? (
        <AppCard
          role="region"
          aria-labelledby="scheduled-started-heading"
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-6"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <div className="flex flex-wrap items-center gap-2">
              <TemplateBadge templateKey={startedScheduled.template_key} />
              <h2 id="scheduled-started-heading" className="text-base font-medium">
                {startedScheduled.name} is ready
              </h2>
            </div>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              Your scheduled challenge has started. Make it active to show it on the dashboard.
            </p>
          </div>
          <SetActiveChallengeButton challengeId={startedScheduled.id} label="Make active" />
        </AppCard>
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
        <AppCard
          blur={1}
          refraction={50}
          bezel={14}
          frost={0.42}
          className="mt-6"
          contentClassName="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm leading-relaxed"
        >
          <span className="min-w-0 flex-1 basis-64">{callout}</span>
          {statusCode === "past-due" ? (
            <Button href="/challenges/new">Start another challenge</Button>
          ) : null}
        </AppCard>
      ) : null}

      <SavingsGrid challenge={challenge} entries={entries} canSave={canSave} />

      {summary.completedSlots === 0 ? (
        <AppCard
          role="region"
          aria-labelledby="reset-heading"
          blur={2}
          refraction={60}
          bezel={16}
          frost={0.42}
          className="mt-6"
          contentClassName="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        >
          <div>
            <h2 id="reset-heading" className="text-base font-medium">Done with this empty challenge?</h2>
            <p className="mt-1 text-sm leading-relaxed opacity-70">
              No savings recorded yet. You can delete this empty challenge and start another.
            </p>
          </div>
          <ResetChallengeButton
            challengeId={challenge.id}
            expectedRevision={challenge.revision}
            triggerLabel="Delete empty challenge"
          />
        </AppCard>
      ) : null}

    </main>
    </AppViewTransition>
  );
}

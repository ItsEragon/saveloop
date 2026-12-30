import Link from "next/link";
import { nextChallengeTemplate } from "@/config/challenges";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import {
  challengeStatusCode,
  formatPercent,
  summarizeChallenge,
} from "@/lib/savings/calculations";
import { formatSavedDate, localDateInTimeZone } from "@/lib/savings/dates";
import ArchiveChallengeButton from "@/components/savings/ArchiveChallengeButton";
import ExtendChallengeButton from "@/components/savings/ExtendChallengeButton";
import MilestoneTrack from "@/components/savings/MilestoneTrack";
import ProgressRing from "@/components/savings/ProgressRing";
import ResetChallengeButton from "@/components/savings/ResetChallengeButton";
import SetActiveChallengeButton from "@/components/savings/SetActiveChallengeButton";
import GlassPill from "@/components/ui/GlassPill";
import GlassSurface from "@/components/ui/GlassSurface";
import TemplateBadge from "@/components/ui/TemplateBadge";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const STATUS_LABELS = {
  active: "In progress",
  upcoming: "Upcoming",
  "past-due": "Past due",
  completed: "Completed",
  archived: "Archived",
};

const STATUS_BADGE_CLASSES = {
  active: "border-deep-teal/15 bg-white text-deep-teal dark:border-white/15 dark:bg-white/5 dark:text-white",
  upcoming: "border-deep-teal/15 bg-white text-deep-teal dark:border-white/15 dark:bg-white/5 dark:text-white",
  "past-due": "border-gold/40 bg-gold/10 text-deep-teal dark:border-gold/40 dark:bg-gold/10 dark:text-gold",
  completed: "border-jade/25 bg-jade/10 text-jade dark:border-mint/25 dark:bg-mint/10 dark:text-mint",
  archived: "border-deep-teal/15 bg-white/60 text-deep-teal opacity-75 dark:border-white/15 dark:bg-white/5 dark:text-white",
};

const GROUPS = [
  { key: "active", title: "In progress" },
  { key: "upcoming", title: "Upcoming" },
  { key: "past-due", title: "Past due" },
  { key: "completed", title: "Completed" },
  { key: "archived", title: "Archived" },
];

export default function ChallengesView({ items, activeId = null }) {
  const decorated = items.map(({ challenge, entries }) => {
    const summary = summarizeChallenge(challenge, entries);
    const today = localDateInTimeZone(challenge.timezone);
    const status = challengeStatusCode(challenge, today, summary.completedSlots);
    const nextTemplate = nextChallengeTemplate(challenge.template_key);
    const canExtend = Boolean(nextTemplate) && !challenge.archived_at && today <= challenge.end_date;
    return {
      challenge,
      summary,
      status,
      nextTemplate,
      canExtend,
      isActive: challenge.id === activeId,
    };
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-jade dark:text-mint">Challenges</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Your challenges</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-70">
            Choose which challenge is active on the dashboard. You can extend a challenge until its
            last day, or schedule the next one after your open challenge ends.
          </p>
        </div>
        <GlassPill>
          <Link href="/challenges/new" className={glassPillButtonClass}>
            Start a new challenge
          </Link>
        </GlassPill>
      </section>

      {decorated.length === 0 ? (
        <GlassSurface className="mt-6" contentClassName="p-6 text-center">
          <p className="text-sm opacity-70">No challenges yet.</p>
          <GlassPill className="mt-4">
            <Link href="/challenges/new" className={glassPillButtonClass}>
              Start a new challenge
            </Link>
          </GlassPill>
        </GlassSurface>
      ) : null}

      {GROUPS.map((group) => {
        const groupItems = decorated
          .filter((item) => item.status === group.key)
          .sort((a, b) =>
            Number(b.isActive) - Number(a.isActive)
            || b.challenge.created_at.localeCompare(a.challenge.created_at)
            || b.challenge.id.localeCompare(a.challenge.id));
        if (groupItems.length === 0) return null;
        return (
          <section key={group.key} aria-labelledby={`challenges-${group.key}`} className="mt-8">
            <h2 id={`challenges-${group.key}`} className="text-lg font-bold tracking-tight">
              {group.title}{" "}
              <span className="text-sm font-semibold opacity-60">{groupItems.length}</span>
            </h2>
            <div className="mt-3 space-y-4">
              {groupItems.map(({ challenge, summary, status, nextTemplate, canExtend, isActive }) => {
                const locale = localeForCurrency(challenge.currency);
                return (
                  <GlassSurface
                    key={challenge.id}
                    role="region"
                    aria-labelledby={`challenge-title-${challenge.id}`}
                    contentClassName="p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 basis-64">
                        <TemplateBadge templateKey={challenge.template_key} />
                        <h3
                          id={`challenge-title-${challenge.id}`}
                          className="mt-2 break-words text-xl font-bold tracking-tight"
                        >
                          {challenge.name}
                        </h3>
                        <p className="mt-1 text-sm opacity-70">
                          {formatSavedDate(challenge.start_date, locale)} –{" "}
                          {formatSavedDate(challenge.end_date, locale)} · {challenge.timezone}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex min-h-8 items-center rounded-pill border px-3 text-xs font-semibold ${STATUS_BADGE_CLASSES[status] ?? STATUS_BADGE_CLASSES.active}`}>
                          {STATUS_LABELS[status] ?? status}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-4">
                      <ProgressRing
                        percent={summary.percent}
                        size={68}
                        strokeWidth={7}
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                          <p className="font-semibold tabular-nums">
                            {formatMoney(summary.totalSavedMinor, challenge.currency)} /{" "}
                            {formatMoney(summary.targetMinor, challenge.currency)}
                          </p>
                          <p className="opacity-70 tabular-nums">
                            {summary.completedSlots} / {challenge.slot_count} slots · {formatPercent(summary.percent)}
                          </p>
                        </div>
                        <MilestoneTrack percent={summary.percent} className="mt-2" />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <div
                        className={
                          canExtend
                            ? "grid w-full grid-cols-1 gap-2 min-[375px]:grid-cols-2 sm:flex sm:w-auto"
                            : "flex flex-wrap items-center gap-2"
                        }
                      >
                        {isActive ? (
                          <GlassPill className={canExtend ? "w-full sm:w-auto" : ""}>
                            <Link
                              href="/"
                              className={`${glassPillButtonClass} ${canExtend ? "px-2.5 min-[390px]:px-3 sm:px-5" : ""}`}
                            >
                              Open dashboard
                            </Link>
                          </GlassPill>
                        ) : (
                          <SetActiveChallengeButton
                            challengeId={challenge.id}
                            className={canExtend ? "w-full sm:w-auto" : ""}
                            compact={canExtend}
                          />
                        )}
                        {canExtend ? (
                          <ExtendChallengeButton
                            challenge={challenge}
                            nextTemplate={nextTemplate}
                            className="w-full sm:w-auto"
                            compact
                          />
                        ) : null}
                      </div>
                      {challenge.archived_at ? (
                        <ArchiveChallengeButton
                          challengeId={challenge.id}
                          expectedRevision={challenge.revision}
                          archived
                        />
                      ) : summary.completedSlots >= challenge.slot_count ? (
                        <ArchiveChallengeButton
                          challengeId={challenge.id}
                          expectedRevision={challenge.revision}
                        />
                      ) : null}
                      {summary.completedSlots === 0 ? (
                        <ResetChallengeButton
                          challengeId={challenge.id}
                          expectedRevision={challenge.revision}
                          triggerLabel="Delete"
                          title="Delete this empty challenge?"
                          description="This removes the empty challenge. No savings have been recorded. This cannot be undone."
                          confirmLabel="Delete challenge"
                        />
                      ) : null}
                    </div>
                  </GlassSurface>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}

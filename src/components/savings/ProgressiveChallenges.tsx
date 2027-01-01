"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Challenge, ChallengeSummary } from "@/lib/types";
import type { ChallengeTemplate } from "@/config/challenges";
import { formatMoney, localeForCurrency } from "@/lib/savings/currency";
import { formatPercent } from "@/lib/savings/calculations";
import { formatSavedDate } from "@/lib/savings/dates";
import ArchiveChallengeButton from "@/components/savings/ArchiveChallengeButton";
import ExtendChallengeButton from "@/components/savings/ExtendChallengeButton";
import MilestoneTrack from "@/components/savings/MilestoneTrack";
import ProgressRing from "@/components/savings/ProgressRing";
import ResetChallengeButton from "@/components/savings/ResetChallengeButton";
import SetActiveChallengeButton from "@/components/savings/SetActiveChallengeButton";
import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";
import TemplateBadge from "@/components/ui/TemplateBadge";

export interface DecoratedChallenge {
  challenge: Challenge;
  summary: ChallengeSummary;
  status: string;
  nextTemplate: ChallengeTemplate | null;
  canExtend: boolean;
  isActive: boolean;
}

export interface ChallengeGroup {
  key: string;
  title: string;
  items: DecoratedChallenge[];
}

const STATUS_LABELS: Record<string, string> = {
  active: "In progress",
  upcoming: "Upcoming",
  "past-due": "Past due",
  completed: "Completed",
  archived: "Archived",
};

const STATUS_BADGE_CLASSES: Record<string, string> = {
  active: "border-deep-teal/15 bg-white text-deep-teal dark:border-white/15 dark:bg-white/5 dark:text-white",
  upcoming: "border-deep-teal/15 bg-white text-deep-teal dark:border-white/15 dark:bg-white/5 dark:text-white",
  "past-due": "border-gold/40 bg-gold/10 text-deep-teal dark:border-gold/40 dark:bg-gold/10 dark:text-gold",
  completed: "border-jade/25 bg-jade/10 text-jade dark:border-mint/25 dark:bg-mint/10 dark:text-mint",
  archived: "border-deep-teal/15 bg-white/60 text-deep-teal opacity-75 dark:border-white/15 dark:bg-white/5 dark:text-white",
};

const CHALLENGE_PAGE_SIZE = 8;

export default function ProgressiveChallenges({ groups }: { groups: ChallengeGroup[] }) {
  const [visibleCount, setVisibleCount] = useState(CHALLENGE_PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const total = groups.reduce((count, group) => count + group.items.length, 0);

  const renderedGroups = (() => {
    const { items: rows } = groups.reduce<{ remaining: number; items: ChallengeGroup[] }>(
      (acc, group) => {
        if (acc.remaining <= 0) return acc;
        const shown = group.items.slice(0, acc.remaining);
        return {
          remaining: acc.remaining - shown.length,
          items: [...acc.items, { ...group, items: shown }],
        };
      },
      { remaining: visibleCount, items: [] },
    );
    return rows.filter((group) => group.items.length > 0);
  })();

  const remaining = total - renderedGroups.reduce((count, group) => count + group.items.length, 0);

  const loadMore = useCallback(() => {
    setVisibleCount((count) => Math.min(total, count + CHALLENGE_PAGE_SIZE));
  }, [total]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || remaining <= 0 || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (observed) => {
        if (observed.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, remaining, visibleCount]);

  return (
    <>
      {renderedGroups.map((group) => (
        <section key={group.key} aria-labelledby={`challenges-${group.key}`} className="mt-8">
          <h2 id={`challenges-${group.key}`} className="text-lg font-medium tracking-tight">
            {group.title}
          </h2>
          <div className="mt-3 space-y-4">
            {group.items.map(({ challenge, summary, status, nextTemplate, canExtend, isActive }) => {
              const locale = localeForCurrency(challenge.currency);
              return (
                <AppCard
                  key={challenge.id}
                  role="region"
                  aria-labelledby={`challenge-title-${challenge.id}`}
                  contentClassName="p-5 sm:p-6"
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <TemplateBadge templateKey={challenge.template_key} />
                      <span className={`inline-flex min-h-8 shrink-0 items-center rounded-pill border px-3 text-xs font-medium ${STATUS_BADGE_CLASSES[status] ?? STATUS_BADGE_CLASSES.active}`}>
                        {STATUS_LABELS[status] ?? status}
                      </span>
                    </div>
                    <h3
                      id={`challenge-title-${challenge.id}`}
                      className="mt-2 break-words text-xl font-medium tracking-tight"
                    >
                      {challenge.name}
                    </h3>
                    <p className="mt-1 text-sm text-muted dark:text-muted-dark">
                      {formatSavedDate(challenge.start_date, locale)} —{" "}
                      {formatSavedDate(challenge.end_date, locale)}
                    </p>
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
                        <p className="font-medium tabular-nums">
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
                    {isActive ? (
                      <Button href="/" variant="accent">
                        Open dashboard
                      </Button>
                    ) : (
                      <SetActiveChallengeButton challengeId={challenge.id} primary />
                    )}
                    {canExtend ? (
                      <ExtendChallengeButton challenge={challenge} nextTemplate={nextTemplate} />
                    ) : null}
                    {challenge.archived_at ? (
                      <ArchiveChallengeButton
                        key={`${challenge.id}-archived`}
                        challengeId={challenge.id}
                        expectedRevision={challenge.revision}
                        archived
                      />
                    ) : summary.completedSlots >= challenge.slot_count ? (
                      <ArchiveChallengeButton
                        key={`${challenge.id}-active`}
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
                        quiet
                      />
                    ) : null}
                  </div>
                </AppCard>
              );
            })}
          </div>
        </section>
      ))}

      {remaining > 0 ? (
        <div ref={sentinelRef} className="mt-8 text-center">
          <button
            type="button"
            onClick={loadMore}
            className="slot-tile slot-tile-pending touch-target inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center rounded-pill px-4 py-2 text-center text-sm leading-tight font-semibold transition duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] dark:focus-visible:outline-mint"
          >
            Show {Math.min(CHALLENGE_PAGE_SIZE, remaining)} more challenges ({remaining} remaining)
          </button>
        </div>
      ) : null}
    </>
  );
}

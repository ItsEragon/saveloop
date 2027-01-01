import type { SavingsEntry } from "@/lib/types";
import type { Challenge } from "@/lib/types";
import { nextChallengeTemplate } from "@/config/challenges";
import { challengeStatusCode, summarizeChallenge } from "@/lib/savings/calculations";
import { localDateInTimeZone } from "@/lib/savings/dates";
import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";
import ProgressiveChallenges from "./ProgressiveChallenges";

const GROUPS = [
  { key: "active", title: "In progress" },
  { key: "upcoming", title: "Upcoming" },
  { key: "past-due", title: "Past due" },
  { key: "completed", title: "Completed" },
  { key: "archived", title: "Archived" },
];

export default function ChallengesView({
  items,
  activeId = null,
}: {
  items: Array<{ challenge: Challenge; entries: SavingsEntry[] }>;
  activeId?: string | null;
}) {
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

  const groups = GROUPS.map((group) => ({
    ...group,
    items: decorated
      .filter((item) => item.status === group.key)
      .sort((a, b) =>
        Number(b.isActive) - Number(a.isActive)
        || (b.challenge.created_at ?? "").localeCompare(a.challenge.created_at ?? "")
        || b.challenge.id.localeCompare(a.challenge.id)),
  })).filter((group) => group.items.length > 0);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <section className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Your challenges</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted dark:text-muted-dark">
            Choose what appears on your dashboard and manage each challenge.
          </p>
        </div>
        <Button href="/challenges/new">Start a new challenge</Button>
      </section>

      {groups.length === 0 ? (
        <AppCard className="mt-6" contentClassName="p-6 text-center">
          <p className="text-sm opacity-70">No challenges yet.</p>
          <Button href="/challenges/new" className="mt-4">
            Start a new challenge
          </Button>
        </AppCard>
      ) : (
        <ProgressiveChallenges groups={groups} />
      )}
    </main>
  );
}

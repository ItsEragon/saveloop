import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { loadInitialChallengeWithEntries } from "@/lib/savings/data";
import { localDateInTimeZone } from "@/lib/savings/dates";
import {
  parseChartRange,
  parseReportPeriod,
  resolveReportAnchor,
} from "@/lib/savings/reports";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import ReportsView from "@/components/reports/ReportsView";

async function Reports({ searchParams }) {
  const { client, userId } = await requirePageAccess();
  let challenge;
  let entries;
  try {
    ({ challenge, entries } = await loadInitialChallengeWithEntries(client, userId));
  } catch {
    return <LoadError retryHref="/reports" />;
  }
  if (!challenge) redirect("/setup");

  const params = (await searchParams) ?? {};
  const today = localDateInTimeZone(challenge.timezone);
  const period = parseReportPeriod(typeof params.period === "string" ? params.period : undefined);
  const range = parseChartRange(typeof params.range === "string" ? params.range : undefined);
  const anchor = resolveReportAnchor({
    challenge,
    today,
    anchor: typeof params.anchor === "string" ? params.anchor : undefined,
  });

  return (
    <ReportsView
      challenge={challenge}
      entries={entries}
      today={today}
      period={period}
      anchor={anchor}
      range={range}
      month={typeof params.month === "string" ? params.month : undefined}
    />
  );
}

export default function Page({ searchParams }) {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="reports" />
      <Suspense fallback={<AppSkeleton width="wide" variant="reports" />}>
        <Reports searchParams={searchParams} />
      </Suspense>
      <AppFooter width="wide" />
    </div>
  );
}

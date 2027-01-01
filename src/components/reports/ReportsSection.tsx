"use client";

import AppViewTransition from "@/components/ui/AppViewTransition";
import { useSearchParams } from "next/navigation";
import { localDateInTimeZone } from "@/lib/savings/dates";
import {
  parseChartRange,
  parseReportPeriod,
  resolveReportAnchor,
} from "@/lib/savings/reports";
import ReportsView from "@/components/reports/ReportsView";
import { useSavingsBootstrap } from "@/components/savings/SavingsProvider";

export default function ReportsSection() {
  const searchParams = useSearchParams();
  const { challenge, entries } = useSavingsBootstrap();
  const today = localDateInTimeZone(challenge.timezone);
  const period = parseReportPeriod(searchParams.get("period") ?? undefined);
  const range = parseChartRange(searchParams.get("range") ?? undefined);
  const anchor = resolveReportAnchor({
    challenge,
    today,
    anchor: searchParams.get("anchor") ?? undefined,
  });

  return (
    <AppViewTransition
      enter={{ "section-tab": "vt-in", default: "none" }}
      exit={{ "section-tab": "vt-out", default: "none" }}
      default="none"
    >
      <ReportsView
        challenge={challenge}
        entries={entries}
        today={today}
        period={period}
        anchor={anchor}
        range={range}
        month={searchParams.get("month") ?? undefined}
      />
    </AppViewTransition>
  );
}

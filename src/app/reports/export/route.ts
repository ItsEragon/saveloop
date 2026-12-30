import { isAuthEnabled } from "@/lib/auth/config";
import { getAuthContext } from "@/lib/auth/session";
import { loadActiveChallengeWithEntries } from "@/lib/savings/data";
import { localDateInTimeZone } from "@/lib/savings/dates";
import {
  buildPeriodCsv,
  parseReportPeriod,
  periodRange,
  resolveReportAnchor,
} from "@/lib/savings/reports";

const baseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

function textResponse(message, status) {
  return new Response(message, {
    status,
    headers: { ...baseHeaders, "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request) {
  if (!isAuthEnabled()) return textResponse("Not found", 404);

  const context = await getAuthContext();
  if (context.state === "anonymous") return textResponse("Unauthorized", 401);
  if (context.state === "pending") return textResponse("Forbidden", 403);
  if (context.state !== "signed-in") return textResponse("Unavailable", 503);

  try {
    const { challenge, entries } = await loadActiveChallengeWithEntries(
      context.client,
      context.userId,
    );
    if (!challenge) return textResponse("No challenge found", 404);

    const url = new URL(request.url);
    const today = localDateInTimeZone(challenge.timezone);
    const period = parseReportPeriod(url.searchParams.get("period") ?? undefined);
    const anchor = resolveReportAnchor({
      challenge,
      today,
      anchor: url.searchParams.get("anchor") ?? undefined,
    });
    const range = periodRange(period, anchor);
    if (!range) return textResponse("Invalid period", 400);
    const csv = buildPeriodCsv({ challenge, entries, period, anchor });
    const filename = `saveloop-${range.start}-to-${range.end}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch {
    return textResponse("Unavailable", 503);
  }
}

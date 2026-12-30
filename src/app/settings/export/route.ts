import { isAuthEnabled } from "@/lib/auth/config";
import { getAuthContext } from "@/lib/auth/session";
import { buildBackupDocument } from "@/lib/savings/backup";
import { loadChallengesWithEntries, loadProfile } from "@/lib/savings/data";
import { localDateInTimeZone } from "@/lib/savings/dates";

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

export async function GET() {
  if (!isAuthEnabled()) return textResponse("Not found", 404);

  const context = await getAuthContext();
  if (context.state === "anonymous") return textResponse("Unauthorized", 401);
  if (context.state === "pending") return textResponse("Forbidden", 403);
  if (context.state !== "signed-in") return textResponse("Unavailable", 503);

  try {
    const [challenges, profile] = await Promise.all([
      loadChallengesWithEntries(context.client, context.userId),
      loadProfile(context.client, context.userId),
    ]);
    if (challenges.length === 0 || !challenges[0].challenge) return textResponse("No challenge found", 404);

    const backup = buildBackupDocument({
      profile,
      challenges,
      activeChallengeId: profile?.active_challenge_id,
    });
    const timezone = profile?.timezone ?? challenges[0].challenge!.timezone;
    const day = localDateInTimeZone(timezone);
    return new Response(JSON.stringify(backup, null, 2) + "\n", {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="saveloop-backup-${day}.json"`,
      },
    });
  } catch {
    return textResponse("Unavailable", 503);
  }
}

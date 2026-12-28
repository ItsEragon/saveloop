import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { requirePageAccess } from "@/lib/auth/session";
import { loadEntries, loadInitialChallenge } from "@/lib/savings/data";
import AppHeader from "@/components/savings/AppHeader";
import AppFooter from "@/components/savings/AppFooter";
import AppSkeleton from "@/components/savings/AppSkeleton";
import LoadError from "@/components/savings/LoadError";
import HistoryList from "@/components/savings/HistoryList";

async function History() {
  const { client, userId } = await requirePageAccess();
  let challenge;
  try {
    challenge = await loadInitialChallenge(client, userId);
  } catch {
    return <LoadError retryHref="/app/history" />;
  }
  if (!challenge) redirect("/app/setup");

  let entries;
  try {
    entries = await loadEntries(client, challenge.id, challenge.slot_count);
  } catch {
    return <LoadError retryHref="/app/history" />;
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 sm:px-6">
        <div className="mt-2">
          <p className="text-sm font-semibold text-jade dark:text-mint">{challenge.name}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">History</h1>
          <p className="mt-2 text-sm opacity-70">Newest savings first.</p>
        </div>

        {entries.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-deep-teal/15 p-8 text-center dark:border-white/15">
            <p className="text-sm opacity-70">No savings recorded yet.</p>
            <Link
              href="/app"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-jade px-5 text-sm font-semibold text-white transition hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-jade dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
            >
              Go to the grid
            </Link>
          </div>
        ) : (
          <div className="mt-4">
            <HistoryList challenge={challenge} entries={entries} />
          </div>
        )}
    </main>
  );
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="min-h-dvh bg-jade/5 text-deep-teal dark:bg-deep-teal dark:text-white">
      <AppHeader active="history" />
      <Suspense fallback={<AppSkeleton width="medium" variant="history" />}>
        <History />
      </Suspense>
      <AppFooter width="medium" />
    </div>
  );
}

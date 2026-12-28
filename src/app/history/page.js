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
import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

async function History() {
  const { client, userId } = await requirePageAccess();
  let challenge;
  try {
    challenge = await loadInitialChallenge(client, userId);
  } catch {
    return <LoadError retryHref="/history" />;
  }
  if (!challenge) redirect("/setup");

  let entries;
  try {
    entries = await loadEntries(client, challenge.id, challenge.slot_count);
  } catch {
    return <LoadError retryHref="/history" />;
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 sm:px-6">
        <div className="mt-2">
          <p className="text-sm font-semibold text-jade dark:text-mint">{challenge.name}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">History</h1>
          <p className="mt-2 text-sm opacity-70">Newest savings first.</p>
        </div>

        {entries.length === 0 ? (
          <GlassSurface className="mt-6" contentClassName="p-8 text-center">
            <p className="text-sm opacity-70">No savings recorded yet.</p>
            <GlassPill className="mt-4">
              <Link href="/" className={`${glassPillItemClass} min-h-11 px-5`}>
                Go to the grid
              </Link>
            </GlassPill>
          </GlassSurface>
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
    <div className="app-ambient min-h-dvh text-deep-teal dark:text-white">
      <AppHeader active="history" />
      <Suspense fallback={<AppSkeleton width="medium" variant="history" />}>
        <History />
      </Suspense>
      <AppFooter width="medium" />
    </div>
  );
}

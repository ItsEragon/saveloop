"use client";

import AppViewTransition from "@/components/ui/AppViewTransition";
import HistoryList from "@/components/savings/HistoryList";
import { useSavingsBootstrap } from "@/components/savings/SavingsProvider";
import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";

export default function HistorySection() {
  const { challenge, entries } = useSavingsBootstrap();
  return (
    <AppViewTransition
      enter={{ "section-tab": "vt-in", default: "none" }}
      exit={{ "section-tab": "vt-out", default: "none" }}
      default="none"
    >
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <div className="mt-2">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">History</h1>
        <p className="mt-2 text-sm text-muted dark:text-muted-dark">
          {challenge.name} · Newest savings first.
        </p>
      </div>

      {entries.length === 0 ? (
        <AppCard className="mt-6" contentClassName="p-6 text-center">
          <p className="text-sm opacity-70">No savings recorded yet.</p>
          <Button href="/" className="mt-4">Go to the grid</Button>
        </AppCard>
      ) : (
        <div className="mt-4">
          <HistoryList challenge={challenge} entries={entries} />
        </div>
      )}
    </main>
    </AppViewTransition>
  );
}

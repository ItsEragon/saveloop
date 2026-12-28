import Image from "next/image";
import Link from "next/link";
import { app } from "@/config/app";

export const metadata = { title: `Privacy · ${app.name}` };

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-jade/5 px-4 py-10 text-deep-teal dark:bg-deep-teal dark:text-white sm:px-6">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="inline-block rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <picture>
            <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
            <Image
              src="/brand/saveloop.svg"
              alt={app.name}
              width={381}
              height={100}
              className="h-auto w-32"
              loading="eager"
            />
          </picture>
        </Link>

        <article className="mt-6 rounded-3xl border border-deep-teal/10 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-white/5">
          <p className="text-sm font-semibold text-jade dark:text-mint">Privacy &amp; manual tracker</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">A simple note about your data</h1>

          <p className="mt-5 text-base leading-relaxed opacity-80">
            SaveLoop is a manual tracker. It does not connect to your bank, hold money or move funds.
            You record amounts you have set aside elsewhere.
          </p>

          <h2 className="mt-7 text-lg font-bold">What is stored</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Your Google email and Supabase user ID, challenge settings, optional display preferences and
            the savings entries you confirm. Authentication cookies keep you signed in on this device.
          </p>

          <h2 className="mt-6 text-lg font-bold">How it is used</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Your records are shown only to your signed-in account. Database row-level security enforces
            ownership. SaveLoop currently has no analytics or advertising trackers.
          </p>

          <h2 className="mt-6 text-lg font-bold">Your choices</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            During the private beta, contact the person who invited you to request a copy of your data or
            account deletion. Signing out clears the session on this device but keeps your saved records.
          </p>
        </article>

        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
        >
          Back to {app.name}
        </Link>
      </div>
    </main>
  );
}

import Link from "next/link";
import { app } from "@/config/app";
import BrandLogo from "@/components/ui/BrandLogo";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

export const metadata = { title: `Privacy — ${app.name}` };

export default function PrivacyPage() {
  return (
    <main className="app-ambient min-h-dvh px-4 py-10 text-deep-teal dark:text-white sm:px-6">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="inline-block rounded-compact focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <BrandLogo className="h-7 w-auto sm:h-8" alt="" />
        </Link>

        <GlassSurface className="mt-6" contentClassName="p-6 sm:p-8">
          <p className="text-sm font-semibold text-jade dark:text-mint">Privacy &amp; manual tracker</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">A simple note about your data</h1>

          <p className="mt-5 text-base leading-relaxed opacity-80">
            SaveLoop is a manual tracker. It does not connect to your bank, hold money or move funds.
            You record amounts you have set aside elsewhere.
          </p>

          <h2 className="mt-7 text-lg font-bold">What is stored</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Your Google email and Supabase user ID, optional display name and preferences, challenge
            settings and the savings entries you confirm. Authentication cookies keep you signed in on
            this device.
          </p>

          <h2 className="mt-6 text-lg font-bold">How it is used</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Your records are shown only to your signed-in account. Database row-level security enforces
            ownership. SaveLoop currently has no analytics or advertising trackers.
          </p>

          <h2 className="mt-6 text-lg font-bold">Your choices</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            In Account settings (from the avatar menu in the header) you can update your display name,
            download a JSON backup or request account deletion. Deleting your account starts a 30-day
            grace period: signing in again and choosing Keep my account cancels
            deletion. After 30 days your account, profile, challenge and saved entries are permanently
            deleted, along with your admission row. Private audit rows keep only your random account ID
            and the action taken. Signing out clears the session on this device but keeps your saved
            records.
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-80">
            Empty accounts with no challenge are removed after 6 months without signing in. If you delete
            your account, download a backup first if you may want to restore your challenge later.
          </p>
        </GlassSurface>

        <GlassPill className="mt-6">
          <Link href="/" className={glassPillButtonClass}>
            Back to {app.name}
          </Link>
        </GlassPill>
      </div>
    </main>
  );
}

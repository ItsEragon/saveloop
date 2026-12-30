import Link from "next/link";
import { app } from "@/config/app";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

export const metadata = { title: `Privacy — ${app.name}` };

export default function PrivacyPage() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <AppHeader active="public" />
      <main className="flex-1 px-4 pb-10 pt-2 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <GlassSurface contentClassName="p-6 sm:p-8">
          <p className="text-sm font-semibold text-jade dark:text-mint">Privacy &amp; manual tracker</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">A simple note about your data</h1>

          <p className="mt-5 text-base leading-relaxed opacity-80">
            SaveLoop is a manual tracker. It does not connect to your bank, hold money or move funds.
            You record amounts you have set aside elsewhere.
          </p>

          <h2 className="mt-7 text-lg font-bold">What is stored</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Your Google email and Supabase user ID, optional display name and preferences, challenges,
            the savings entries you confirm and which milestone celebrations you have already seen.
            Authentication cookies keep you signed in on this device.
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
            deletion. After 30 days your account, profile, challenges and saved entries are permanently
            deleted, along with your admission row. Private audit rows keep only your random account ID
            and the action taken. Signing out clears the session on this device but keeps your saved
            records.
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-80">
            Empty accounts with no challenge are removed after 6 months without signing in. If you delete
            your account, download a backup first if you may want to restore your challenge later.
          </p>

          <h2 className="mt-6 text-lg font-bold">Support through Telegram</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-80">
            Support is handled through Telegram using the link on the{" "}
            <Link
              href="/support"
              className="rounded-compact font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
            >
              Support page
            </Link>
            . Opening Telegram leaves SaveLoop, and Telegram handles those chats under its own privacy
            terms. SaveLoop does not store those messages. Don&apos;t send passwords, bank details or
            sensitive financial information.
          </p>
        </GlassSurface>

        <div className="mt-6 flex justify-center">
          <GlassPill>
            <Link href="/" className={glassPillButtonClass}>
              Back to {app.name}
            </Link>
          </GlassPill>
        </div>
      </div>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}

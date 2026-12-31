import Link from "next/link";
import { app } from "@/config/app";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import Button from "@/components/ui/Button";
import GlassSurface from "@/components/ui/GlassSurface";

export const metadata = { title: `Terms — ${app.name}` };

export default function TermsPage() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <AppHeader active="public" />
      <main className="flex-1 px-4 pb-10 pt-2 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <GlassSurface contentClassName="p-6 sm:p-8">
          <p className="text-sm font-semibold text-jade dark:text-mint">Terms</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            A simple note about using {app.name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted dark:text-muted-dark">
            By signing in or using {app.name}, you agree to these plain-language terms and the{" "}
            <Link
              href="/privacy"
              className="rounded-compact font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
            >
              privacy note
            </Link>
            .
          </p>

          <h2 className="mt-7 text-lg font-bold">What SaveLoop is</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            SaveLoop is a manual savings tracker. It does not connect to your bank, hold money or move
            funds, and it does not provide financial, investment, tax or legal advice. You decide what
            to record based on money you have set aside yourself.
          </p>

          <h2 className="mt-6 text-lg font-bold">Using your account</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            Sign-in uses Google. SaveLoop is currently an invite-only beta: new accounts need owner
            approval before any data is accessible. Keep access to your Google account secure and use
            your own account only. You are responsible for activity performed through your signed-in
            session.
          </p>

          <h2 className="mt-6 text-lg font-bold">Acceptable use</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            Don&apos;t try to access another person&apos;s account or data, bypass access controls,
            disrupt the service, upload harmful files, or use automated requests to overload it. SaveLoop
            may limit or revoke access if the service is misused.
          </p>

          <h2 className="mt-6 text-lg font-bold">Your data</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            You can update your display name, download a JSON backup and restore it into an empty
            account from Account settings. Requesting deletion starts a 30-day grace period where signing
            in and choosing Keep my account cancels it. After 30 days the account, profile, challenges
            and entries are permanently deleted. Empty accounts with no challenge are removed after 6
            months without signing in. Keep your own backups of anything important.
          </p>

          <h2 className="mt-6 text-lg font-bold">Support</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            Support is handled through Telegram using the link on the{" "}
            <Link
              href="/support"
              className="rounded-compact font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
            >
              Support page
            </Link>
            . Telegram is a separate service with its own terms; SaveLoop does not store those chats.
            Don&apos;t send passwords, bank details or sensitive financial information there.
          </p>

          <h2 className="mt-6 text-lg font-bold">Availability and changes</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            SaveLoop is an early beta provided as-is. Features, templates and limits may change, and
            availability is not guaranteed. We work to keep data safe and accurate, but cannot promise
            uninterrupted access or recovery without a backup.
          </p>
        </GlassSurface>

        <div className="mt-6 flex justify-center">
          <Button href="/">Back to {app.name}</Button>
        </div>
      </div>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}

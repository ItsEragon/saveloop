import Link from "next/link";
import { app } from "@/config/app";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

export const metadata = { title: `Support — ${app.name}` };

const faqs = [
  [
    "Is SaveLoop a bank or does it move money?",
    "No. SaveLoop is a manual tracker: it does not connect to your bank, hold money or transfer funds. You record amounts you have already set aside elsewhere.",
  ],
  [
    "How do the challenge durations work?",
    "Challenges are 30, 60, 90 or 365 days, with amounts from 1 to that many currency units. Save slots in any order, skip days freely, and extend one step at a time (30 → 60 → 90 → 365) until the last day.",
  ],
  [
    "How do backups and restore work?",
    "In Account settings choose Download backup to save a JSON file with your profile, every challenge and all entries. You can restore that file only into an account with no challenges; historical saving dates are preserved.",
  ],
  [
    "How do I delete my account?",
    "In Account settings choose Delete account. You get a 30-day grace period: sign in again and choose Keep my account to cancel. After 30 days the account and data are permanently deleted. Download a backup first if you may want to restore it later.",
  ],
  [
    "Why do I see “Approval needed”?",
    "SaveLoop is in a private beta. After signing in with Google, send the account ID shown on that page to the owner through Telegram, then check the page again.",
  ],
  [
    "Who can see my entries?",
    "Only your signed-in account. Database row-level security enforces ownership; there are no analytics or advertising trackers. Messages you send over Telegram are separate from SaveLoop and handled by Telegram.",
  ],
  [
    "Can I install SaveLoop on my phone?",
    "Yes. On iPhone or iPad, open SaveLoop in Safari, tap Share, then choose Add to Home Screen. On Android Chrome, open the browser menu and choose Add to Home screen or Install app. SaveLoop keeps working as an app and shows a friendly offline page when there is no connection.",
  ],
];

export default function SupportPage() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <AppHeader active="public" />
      <main className="flex-1 px-4 pb-10 pt-2 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <GlassSurface contentClassName="p-6 sm:p-8">
          <p className="text-sm font-semibold text-jade dark:text-mint">Support</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">How can we help?</h1>
          <p className="mt-4 text-base leading-relaxed opacity-80">
            SaveLoop is a small manual savings tracker. If something is unclear, or you want to report
            a problem or share an idea, message the owner on Telegram.
          </p>

          <div className="mt-5 rounded-inset bg-jade/5 p-4 dark:bg-white/5">
            <p className="text-sm font-semibold text-jade dark:text-mint">Talk to the owner</p>
            <p className="mt-1 text-sm leading-relaxed opacity-75">
              Telegram is where support happens for now. It opens in the Telegram app or website.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={app.supportTelegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-pill bg-jade px-5 text-sm font-semibold text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
              >
                Chat on Telegram
              </a>
              <span className="text-xs font-medium opacity-60">Opens in a new tab</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed opacity-70">
            Chats happen on Telegram under its own privacy terms. SaveLoop does not store those messages.
            Don&apos;t send passwords, bank details or sensitive financial information.
          </p>

          <h2 className="mt-7 text-lg font-bold">Common questions</h2>
          <dl className="mt-3 space-y-4">
            {faqs.map(([question, answer]) => (
              <div key={question}>
                <dt className="text-sm font-semibold">{question}</dt>
                <dd className="mt-1 text-sm leading-relaxed opacity-80">{answer}</dd>
              </div>
            ))}
          </dl>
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

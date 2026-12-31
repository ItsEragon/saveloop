import Link from "next/link";
import { app } from "@/config/app";
import BrandLogo from "@/components/ui/BrandLogo";
import CopyIdButton from "@/components/ui/CopyIdButton";
import GlassSurface from "@/components/ui/GlassSurface";
import PublicFooterLinks from "@/components/ui/PublicFooterLinks";
import TemplateBadge from "@/components/ui/TemplateBadge";
import { signIn, signOut } from "./actions";
import Submit from "./submit";

const messages = {
  cancelled: "Google sign-in was cancelled or declined. You can try again.",
  callback: "This sign-in link is invalid or has expired. Start again here.",
  unavailable: "We couldn't check your access. Check your connection and try again.",
  setup: "Check the app configuration: Supabase URL/key, SAVELOOP_APP_ORIGIN and SAVELOOP_AUTH_ENABLED.",
  revocation: "You're signed out here, but we couldn't confirm session revocation with Supabase.",
  logout: "We couldn't confirm sign-out. Please retry before leaving this device.",
  scheduled: "Your account is scheduled for deletion in 30 days. Sign in again before then and choose Keep my account to cancel.",
};

const linkClass =
  "rounded-compact font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint";

interface AuthScreenProps {
  signedIn?: boolean;
  pendingUserId?: string | null;
  error?: string | null;
}

export default function AuthScreen({ signedIn = false, pendingUserId, error }: AuthScreenProps) {
  const pending = Boolean(pendingUserId);
  const errorKey = typeof error === "string" ? error : "";
  const message = errorKey && Object.hasOwn(messages, errorKey)
    ? messages[errorKey as keyof typeof messages]
    : null;
  const signOutStep = signedIn || pending || error === "logout";
  const showWelcome = !pending && !signedIn && !error;
  const title = pending
    ? "Approval needed"
    : signedIn || error === "logout"
      ? "Your account"
      : `Sign in to ${app.name}`;

  return (
    <main className="app-ambient grid min-h-dvh place-items-center px-5 py-10 text-deep-teal dark:text-white">
      <div className={`w-full ${showWelcome ? "max-w-md" : "max-w-sm"}`}>
        <GlassSurface className="w-full" contentClassName="p-6 text-center sm:p-8">
        <BrandLogo variant="stacked" className="mx-auto h-auto w-28 sm:w-36" />
        <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>

        {pending ? (
          <>
            <p className="mt-4 text-balance leading-relaxed">
              Your Google account is signed in, but it hasn&apos;t been approved for {app.name} yet.
            </p>
            <p className="mt-4 text-sm leading-relaxed">
              Send this account ID to the owner through{" "}
              <Link href="/support" className={linkClass}>
                Support
              </Link>
              , then check this page again.
            </p>
            <code className="mt-3 block break-all rounded-inset bg-white/80 p-3 text-sm font-semibold text-deep-teal dark:bg-white/10 dark:text-white">
              {pendingUserId}
            </code>
            <CopyIdButton value={pendingUserId} />
          </>
        ) : message ? (
          <p role="alert" className="mt-4 rounded-inset bg-gold/15 p-4 text-sm">{message}</p>
        ) : signedIn ? (
          <p className="mt-3 text-balance leading-relaxed">
            You&apos;re signed in with Google on this device.
          </p>
        ) : (
          <p className="mt-3 text-balance leading-relaxed">
            Pick a challenge. Save at your pace. Watch your progress grow.
          </p>
        )}

        {error !== "setup" && (
          <form className={showWelcome ? "mt-6" : "mt-8"} action={signOutStep ? signOut : signIn}>
            <Submit pendingLabel={signOutStep ? "Signing out..." : "Opening Google..."}>
              {signOutStep ? "Sign out" : "Continue with Google"}
            </Submit>
          </form>
        )}

        {showWelcome ? (
          <>
            <div className="mt-6 rounded-inset bg-jade/5 p-4 text-left dark:bg-white/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TemplateBadge templateKey="starter_30" />
                <span className="text-xs font-semibold tabular-nums text-muted dark:text-muted-dark">7 / 30 saved</span>
              </div>
              <div aria-hidden="true" className="mt-3 grid grid-cols-10 gap-1.5">
                {Array.from({ length: 30 }, (_, index) => (
                  <span
                    key={index}
                    className={`flex aspect-square items-center justify-center rounded-compact border ${
                      index < 7
                        ? "border-jade bg-jade text-white dark:border-mint dark:bg-mint dark:text-deep-teal"
                        : "border-deep-teal/10 bg-white/70 dark:border-white/10 dark:bg-white/5"
                    }`}
                  >
                    {index < 7 ? (
                      <svg viewBox="0 0 12 12" className="size-2" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M2 6.2 4.7 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted dark:text-muted-dark">
              A manual tracker for money you set aside yourself. Private to your account and never
              connected to your bank.
            </p>
          </>
        ) : null}
        </GlassSurface>
        <PublicFooterLinks className="mt-4" />
      </div>
    </main>
  );
}

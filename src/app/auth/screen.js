import Link from "next/link";
import { app } from "@/config/app";
import AppFooter from "@/components/savings/AppFooter";
import BrandLogo from "@/components/ui/BrandLogo";
import GlassSurface from "@/components/ui/GlassSurface";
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
  "rounded-compact font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint";

export default function AuthScreen({ signedIn = false, pendingUserId, error }) {
  const pending = Boolean(pendingUserId);
  const message = Object.hasOwn(messages, error) ? messages[error] : null;
  const signOutStep = signedIn || pending || error === "logout";
  const showWelcome = !pending && !signedIn && !error;
  const title = pending
    ? "Approval needed"
    : signedIn || error === "logout"
      ? "Your account"
      : `Sign in to ${app.name}`;

  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <main className="grid flex-1 place-items-center px-5 py-10">
        <GlassSurface
          className={`w-full ${showWelcome ? "max-w-md" : "max-w-sm"}`}
          contentClassName="p-6 text-center sm:p-8"
        >
        <BrandLogo variant="stacked" className="mx-auto h-auto w-28 sm:w-36" />
        <h1 className="mt-8 text-3xl font-bold tracking-tight">{title}</h1>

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
          </>
        ) : message ? (
          <p role="alert" className="mt-4 rounded-inset bg-gold/15 p-4 text-sm">{message}</p>
        ) : signedIn ? (
          <p className="mt-3 text-balance leading-relaxed">
            You&apos;re signed in with Google on this device.
          </p>
        ) : (
          <p className="mt-3 text-balance leading-relaxed">
            Track the money you set aside, one amount at a time.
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
              <p className="text-sm font-semibold text-jade dark:text-mint">How it works</p>
              <ol className="mt-3 space-y-3 text-sm leading-relaxed">
                <li>
                  <span className="font-semibold">1. Choose a duration.</span> Start with 30, 60, 90 or
                  365 days.
                </li>
                <li>
                  <span className="font-semibold">2. Pick amounts at your pace.</span> Save in any order;
                  missed days are never penalized.
                </li>
                <li>
                  <span className="font-semibold">3. See your progress.</span> Reports, streaks and
                  milestones follow your saved entries.
                </li>
              </ol>
            </div>
            <p className="mt-4 text-xs leading-relaxed opacity-70">
              A manual tracker for money you set aside yourself. Private to your account and never
              connected to your bank.
            </p>
          </>
        ) : null}
        </GlassSurface>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}

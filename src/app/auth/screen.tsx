import { app } from "@/config/app";
import BrandLogo from "@/components/ui/BrandLogo";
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

interface AuthScreenProps {
  signedIn?: boolean;
  error?: string | null;
}

export default function AuthScreen({ signedIn = false, error }: AuthScreenProps) {
  const errorKey = typeof error === "string" ? error : "";
  const message = errorKey && Object.hasOwn(messages, errorKey)
    ? messages[errorKey as keyof typeof messages]
    : null;
  const signOutStep = signedIn || error === "logout";
  const showWelcome = !signedIn && !error;
  const title = signedIn || error === "logout"
    ? "Your account"
    : `Sign in to ${app.name}`;

  return (
    <main className="app-ambient grid min-h-dvh place-items-center px-5 py-10 text-deep-teal dark:text-white">
      <div className={`w-full ${showWelcome ? "max-w-md" : "max-w-sm"}`}>
        <GlassSurface className="w-full" contentClassName="p-6 text-center sm:p-8">
        <BrandLogo variant="stacked" className="mx-auto h-auto w-28 sm:w-36" />
        <h1 className="mt-6 text-2xl font-medium tracking-tight sm:text-3xl">{title}</h1>

        {message ? (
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
            <div className="mt-6 rounded-inset bg-deep-teal/[0.045] p-4 text-left dark:bg-white/[0.055]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TemplateBadge templateKey="starter_30" />
                <span className="text-xs font-medium tabular-nums text-muted dark:text-muted-dark">7 / 30 saved</span>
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
                      <svg viewBox="0 0 12 12" className="size-2" fill="none" stroke="currentColor" strokeWidth="1.8">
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

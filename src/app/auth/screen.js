import Image from "next/image";
import { app } from "@/config/app";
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
};

export default function AuthScreen({ signedIn = false, pendingUserId, error }) {
  const pending = Boolean(pendingUserId);
  const message = Object.hasOwn(messages, error) ? messages[error] : null;
  const signOutStep = signedIn || pending || error === "logout";
  const title = pending
    ? "Approval needed"
    : signedIn || error === "logout"
      ? "Your account"
      : `Sign in to ${app.name}`;

  return (
    <main className="app-ambient grid min-h-dvh place-items-center px-5 py-10 text-deep-teal dark:text-white">
      <GlassSurface className="w-full max-w-sm" contentClassName="p-6 text-center sm:p-8">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
          <Image src="/brand/saveloop.svg" alt={app.name} width={381} height={100}
            className="mx-auto h-auto w-48" loading="eager" />
        </picture>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">{title}</h1>
        {pending ? (
          <>
            <p className="mt-4 text-balance leading-relaxed">
              Your Google account is signed in, but it hasn&apos;t been approved for {app.name} yet.
            </p>
            <p className="mt-4 text-sm leading-relaxed">
              Send this account ID to the owner, then check this page again.
            </p>
            <code className="mt-3 block break-all rounded-2xl bg-white/80 p-3 text-sm font-semibold text-deep-teal dark:bg-white/10 dark:text-white">
              {pendingUserId}
            </code>
          </>
        ) : message ? (
          <p role="alert" className="mt-4 rounded-2xl bg-gold/15 p-4 text-sm">{message}</p>
        ) : (
          <p className="mt-3 text-balance leading-relaxed">
            {signedIn ? "You're signed in with Google on this device." :
              "Track the money you set aside, one amount at a time."}
          </p>
        )}
        {error !== "setup" && (
          <form className="mt-8" action={signOutStep ? signOut : signIn}>
            <Submit pendingLabel={signOutStep ? "Signing out..." : "Opening Google..."}>
              {signOutStep ? "Sign out" : "Continue with Google"}
            </Submit>
          </form>
        )}
      </GlassSurface>
    </main>
  );
}

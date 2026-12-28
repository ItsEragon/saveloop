import Image from "next/image";
import { app } from "@/config/app";
import { signIn, signOut } from "./actions";
import Submit from "./submit";

const messages = {
  cancelled: "Google sign-in was cancelled or declined. You can try again.",
  callback: "This sign-in link is invalid or has expired. Start again here.",
  denied: "This account isn’t on the invite list. Choose another Google account.",
  unavailable: "We couldn’t check your session. Check your connection and try again.",
  setup: "Check the Supabase settings and SAVELOOP_DEV_EMAILS in .env.local.",
  revocation: "You?re signed out here, but we couldn?t confirm session revocation with Supabase.",
  logout: "We couldn’t confirm sign-out. Please retry before leaving this device.",
};

export default function AuthScreen({ signedIn = false, error }) {
  const message = Object.hasOwn(messages, error) ? messages[error] : null;
  const logout = signedIn || error === "logout";
  return (
    <main className="grid min-h-dvh place-items-center bg-jade/5 px-5 py-10 text-deep-teal dark:bg-deep-teal dark:text-white">
      <div className="w-full max-w-sm text-center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
          <Image src="/brand/saveloop.svg" alt={app.name} width={381} height={100}
            className="mx-auto h-auto w-48" loading="eager" />
        </picture>
        <h1 className="mt-10 text-3xl font-bold tracking-tight">
          {logout ? "Your account" : `Sign in to ${app.name}`}
        </h1>
        {message ? (
          <p role="alert" className="mt-4 rounded-xl bg-gold/15 p-4 text-sm">{message}</p>
        ) : (
          <p className="mt-3 text-balance leading-relaxed">
            {signedIn ? "You’re signed in with Google on this device." :
              "Track the money you set aside, one amount at a time."}
          </p>
        )}
        {error !== "setup" && (
          <form className="mt-8" action={logout ? signOut : signIn}>
            <Submit pendingLabel={logout ? "Signing out…" : "Opening Google…"}>
              {logout ? "Sign out" : "Continue with Google"}
            </Submit>
          </form>
        )}
      </div>
    </main>
  );
}

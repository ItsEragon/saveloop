import Image from "next/image";
import Link from "next/link";
import { app } from "@/config/app";
import { signOut } from "@/app/auth/actions";
import SignOutButton from "@/components/ui/SignOutButton";

export default function AppHeader({ active }) {
  const isHistory = active === "history";
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <Link
        href="/app"
        aria-label={`${app.name} home`}
        className="rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
      >
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
          <Image
            src="/brand/saveloop.svg"
            alt={app.name}
            width={381}
            height={100}
            className="h-auto w-28 sm:w-32"
            loading="eager"
          />
        </picture>
      </Link>
      <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
        {active === "setup" ? null : isHistory ? (
          <Link
            href="/app"
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-deep-teal underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:text-white dark:focus-visible:outline-mint"
          >
            Dashboard
          </Link>
        ) : (
          <Link
            href="/app/history"
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-deep-teal underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:text-white dark:focus-visible:outline-mint"
          >
            History
          </Link>
        )}
        <form action={signOut}>
          <SignOutButton />
        </form>
      </nav>
    </header>
  );
}

import Image from "next/image";
import Link from "next/link";
import { app } from "@/config/app";
import { signOut } from "@/app/auth/actions";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";
import SignOutButton from "@/components/ui/SignOutButton";

export default function AppHeader({ active }) {
  const isHistory = active === "history";
  const linkClass = `${glassPillItemClass} min-h-11 px-3 sm:px-4`;
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-4 sm:gap-3 sm:px-6">
      <Link
        href="/"
        aria-label={`${app.name} home`}
        className="shrink-0 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
      >
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
          <Image
            src="/brand/saveloop.svg"
            alt={app.name}
            width={381}
            height={100}
            className="h-auto w-24 sm:w-32"
            loading="eager"
          />
        </picture>
      </Link>
      <nav aria-label="Account" className="flex shrink-0 items-center gap-2 sm:gap-3">
        {active === "setup" ? null : isHistory ? (
          <GlassPill>
            <Link href="/" className={linkClass}>
              Dashboard
            </Link>
          </GlassPill>
        ) : (
          <GlassPill>
            <Link href="/history" className={linkClass}>
              History
            </Link>
          </GlassPill>
        )}
        <form action={signOut}>
          <SignOutButton />
        </form>
      </nav>
    </header>
  );
}

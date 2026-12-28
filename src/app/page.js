import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { app } from "@/config/app";
import { isAuthEnabled } from "@/lib/auth/config";

export default function Home() {
  if (
    isAuthEnabled() &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) redirect("/login");
  return (
    <main className="grid min-h-dvh place-items-center bg-white px-6 py-12 text-center text-deep-teal dark:bg-deep-teal dark:text-white">
      <div className="w-full max-w-sm">
        <h1>
          <picture>
            <source
              media="(prefers-color-scheme: dark)"
              srcSet="/brand/saveloop-dark.svg"
            />
            <Image
              src="/brand/saveloop.svg"
              alt={app.name}
              width={381}
              height={100}
              loading="eager"
              className="mx-auto h-auto w-full max-w-xs"
            />
          </picture>
        </h1>
        <p className="mt-7 text-lg leading-relaxed text-balance">
          Pick any amount from your challenge. Set it aside, then mark it saved.
        </p>
        <p className="mt-8 text-sm font-semibold text-jade dark:text-mint">
          Coming soon
        </p>
        <Link
          href="/privacy"
          className="mt-6 inline-block rounded text-sm font-medium underline decoration-jade/40 underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
        >
          Privacy &amp; manual tracker
        </Link>
      </div>
    </main>
  );
}

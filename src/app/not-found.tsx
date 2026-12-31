import Link from "next/link";
import { app } from "@/config/app";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import Button from "@/components/ui/Button";
import GlassSurface from "@/components/ui/GlassSurface";

export const metadata = { title: `Page not found — ${app.name}` };

export default function NotFound() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <AppHeader active="public" />
      <main className="grid flex-1 place-items-center px-4 pb-10 pt-2 sm:px-6">
        <GlassSurface className="w-full max-w-md" contentClassName="p-8 text-center">
          <div
            aria-hidden="true"
            className="mx-auto flex size-16 flex-col items-center justify-center rounded-inset bg-jade text-white shadow-sm dark:bg-mint dark:text-deep-teal"
          >
            <span className="text-[11px] font-semibold leading-none tabular-nums opacity-85">
              404
            </span>
            <span className="mt-1 text-[11px] font-bold leading-none">
              Not found
            </span>
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            This page slipped through the loop.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">
            The link may be broken or the page has moved. Your savings are still right where you left them.
          </p>
          <div className="mt-7 flex flex-col items-center gap-4">
            <Button href="/">Back to {app.name}</Button>
            <Link
              href="/support"
              className="inline-flex min-h-11 items-center rounded-compact px-2 text-sm font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
            >
              Get help
            </Link>
          </div>
        </GlassSurface>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}

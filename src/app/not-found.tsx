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
          <p
            aria-hidden="true"
            className="text-5xl font-medium tracking-tight tabular-nums text-deep-teal/30 sm:text-6xl dark:text-white/25"
          >
            404
          </p>
          <h1 className="mt-3 text-2xl font-medium tracking-tight text-balance sm:text-3xl">
            This page slipped through the loop.
          </h1>
          <div className="mt-6">
            <Button href="/">Back to {app.name}</Button>
          </div>
        </GlassSurface>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}

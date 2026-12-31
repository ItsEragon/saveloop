import { Suspense } from "react";
import Link from "next/link";
import { app } from "@/config/app";
import AccountMenu from "@/components/savings/AccountMenu";
import { HeaderMobileTabs, HeaderNavLinks } from "@/components/savings/HeaderSections";
import BrandLogo from "@/components/ui/BrandLogo";

export default function AppHeader({ active, autoActive = false }: { active?: string; autoActive?: boolean }) {
  const resolved = active ?? "app";
  return (
    <header className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="shrink-0 rounded-compact focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <BrandLogo
            className="h-7 w-auto min-[360px]:h-8 sm:h-9"
            alt=""
          />
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <HeaderNavLinks active={resolved} autoActive={autoActive} />
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="size-11 animate-pulse rounded-pill border border-deep-teal/10 bg-white/60 motion-reduce:animate-none dark:border-white/10 dark:bg-white/10"
              />
            }
          >
            <AccountMenu />
          </Suspense>
        </div>
      </div>
      <HeaderMobileTabs active={resolved} autoActive={autoActive} />
    </header>
  );
}

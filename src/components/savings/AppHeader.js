import { Suspense } from "react";
import Link from "next/link";
import { app } from "@/config/app";
import AccountMenu from "@/components/savings/AccountMenu";
import BrandLogo from "@/components/ui/BrandLogo";
import GlassPill from "@/components/ui/GlassPill";
import GlassTabs from "@/components/ui/GlassTabs";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

const sections = [
  { key: "app", href: "/", label: "Dashboard" },
  { key: "reports", href: "/reports", label: "Reports" },
  { key: "history", href: "/history", label: "History" },
];

export default function AppHeader({ active }) {
  const links = active === "setup" || active === "settings" || active === "challenges" || active === "public"
    ? []
    : sections.filter((section) => section.key !== active);
  const linkClass = glassPillButtonClass;

  return (
    <header className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="shrink-0 rounded-compact focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <BrandLogo
            className="h-5 w-auto min-[360px]:h-6 min-[380px]:h-7 sm:h-8"
            alt=""
          />
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {links.length ? (
            <nav aria-label="Sections" className="hidden items-center gap-2 sm:flex sm:gap-3">
              {links.map((section) => (
                <GlassPill key={section.key}>
                  <Link href={section.href} className={linkClass}>
                    {section.label}
                  </Link>
                </GlassPill>
              ))}
            </nav>
          ) : null}
          <Suspense
            fallback={(
              <div
                aria-hidden="true"
                className="size-11 animate-pulse rounded-pill border border-deep-teal/10 bg-white/60 motion-reduce:animate-none dark:border-white/10 dark:bg-white/10"
              />
            )}
          >
            <AccountMenu />
          </Suspense>
        </div>
      </div>
      {links.length ? (
        <div className="mt-3 sm:hidden">
          <GlassTabs
            value={sections.some((section) => section.key === active) ? active : "app"}
            items={sections.map((section) => ({
              value: section.key,
              label: section.label,
              href: section.href,
            }))}
            label="Sections"
            linkScroll
          />
        </div>
      ) : null}
    </header>
  );
}

import Link from "next/link";
import { app } from "@/config/app";
import { signOut } from "@/app/auth/actions";
import BrandLogo from "@/components/ui/BrandLogo";
import GlassPill from "@/components/ui/GlassPill";
import GlassTabs from "@/components/ui/GlassTabs";
import { glassPillButtonClass } from "@/components/ui/glassStyles";
import SignOutButton from "@/components/ui/SignOutButton";

const sections = [
  { key: "app", href: "/", label: "Dashboard" },
  { key: "reports", href: "/reports", label: "Reports" },
  { key: "history", href: "/history", label: "History" },
];

export default function AppHeader({ active }) {
  const links = active === "setup" || active === "settings"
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
          <form action={signOut}>
            <SignOutButton />
          </form>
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

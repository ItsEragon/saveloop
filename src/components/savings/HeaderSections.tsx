"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "@/components/ui/Button";
import GlassTabs from "@/components/ui/GlassTabs";

const sections = [
  { key: "app", href: "/", label: "Dashboard" },
  { key: "reports", href: "/reports", label: "Reports" },
  { key: "history", href: "/history", label: "History" },
];

function useResolvedActive(active: string, autoActive: boolean) {
  const pathname = usePathname();
  if (!autoActive) return active;
  if (pathname === "/reports" || pathname.startsWith("/reports/")) return "reports";
  if (pathname === "/history" || pathname.startsWith("/history/")) return "history";
  return "app";
}

function visibleLinks(active: string) {
  if (active === "setup" || active === "settings" || active === "challenges" || active === "public") {
    return [];
  }
  return sections.filter((section) => section.key !== active);
}

export function HeaderNavLinks({ active, autoActive = false }: { active: string; autoActive?: boolean }) {
  const resolved = useResolvedActive(active, autoActive);
  const links = visibleLinks(resolved);
  if (!links.length) return null;
  return (
    <nav aria-label="Sections" className="hidden items-center gap-2 sm:flex sm:gap-3">
      {links.map((section) => (
        <Button
          key={section.key}
          href={section.href}
          glass={{ radius: 22 }}
          className="min-h-11 [&_a]:min-h-11 [&_a]:px-6"
        >
          {section.label}
        </Button>
      ))}
    </nav>
  );
}

export function HeaderMobileTabs({ active, autoActive = false }: { active: string; autoActive?: boolean }) {
  const resolved = useResolvedActive(active, autoActive);
  if (!visibleLinks(resolved).length) return null;
  const value = sections.some((section) => section.key === resolved) ? resolved : "app";
  return (
    <div className="mt-3 sm:hidden">
      <GlassTabs
        value={value}
        items={sections.map((section) => ({
          value: section.key,
          label: section.label,
          href: section.href,
        }))}
        label="Sections"
        linkScroll
      />
    </div>
  );
}

"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GlassTabBar } from "@/components/liquid-glass/glass-tab-bar";

function DashboardIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <rect x="3" y="3" width="8" height="8" rx="2.2" />
      <rect x="13" y="3" width="8" height="8" rx="2.2" />
      <rect x="3" y="13" width="8" height="8" rx="2.2" />
      <rect x="13" y="13" width="8" height="8" rx="2.2" />
    </svg>
  );
}

function ReportsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <rect x="4" y="12" width="4" height="8" rx="1.6" />
      <rect x="10" y="7" width="4" height="13" rx="1.6" />
      <rect x="16" y="3" width="4" height="17" rx="1.6" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

const items: { value: string; label: string; href: string; icon: ReactNode }[] = [
  { value: "dashboard", label: "Dashboard", href: "/", icon: <DashboardIcon /> },
  { value: "reports", label: "Reports", href: "/reports", icon: <ReportsIcon /> },
  { value: "history", label: "History", href: "/history", icon: <HistoryIcon /> },
];

function valueForPath(pathname: string) {
  if (pathname === "/reports" || pathname.startsWith("/reports/")) return "reports";
  if (pathname === "/history" || pathname.startsWith("/history/")) return "history";
  return "dashboard";
}

export default function SectionTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const value = valueForPath(pathname);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <div
        className="pointer-events-auto w-[274px] max-w-full"
        style={{ "--tab-bar-accent": "var(--lq-accent)" } as CSSProperties}
      >
        <GlassTabBar
          aria-label="Sections"
          items={items.map(({ value: itemValue, label, icon }) => ({
            value: itemValue,
            label,
            icon,
          }))}
          value={value}
          onValueChange={(next) => {
            const target = items.find((item) => item.value === next);
            if (target) router.push(target.href);
          }}
        />
      </div>
    </div>
  );
}

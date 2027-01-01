"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GlassTabBar } from "@/components/liquid-glass/glass-tab-bar";
import { getGlassEngine } from "@/components/liquid-glass/engine";

// The fixed bar interprets scroll differently from the moving glass surfaces the
// kit was tuned for; strip its cached surroundings mirror so reflections cannot
// lag behind the page while scrolling.
function TabBarGlassPatch() {
  useEffect(() => {
    const engine = getGlassEngine();
    if (!engine) return undefined;
    const add = engine.add;
    engine.add = (view) => {
      if (view.canvas.style.zIndex === "-1" && view.canvas.closest(".section-tab-bar")) {
        const lens = view.lens;
        view.lens = (refresh) => {
          const result = lens(refresh);
          if (result) result.reflection = undefined;
          return result;
        };
      }
      add(view);
    };
    return () => {
      engine.add = add;
    };
  }, []);
  return null;
}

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
  const pathValue = valueForPath(pathname);
  // Keep the bar's controlled value in sync instantly on press; the route value
  // catches up after navigation. Without this, GlassTabBar's single-frame
  // chosen() fallback reads the stale path and sends the lens back first.
  const [pending, setPending] = useState<{ value: string; base: string } | null>(null);
  const [previousPathValue, setPreviousPathValue] = useState(pathValue);
  if (pathValue !== previousPathValue) {
    setPreviousPathValue(pathValue);
    setPending(null);
  }
  const value = pending && pending.base === pathValue ? pending.value : pathValue;

  useEffect(() => {
    // Warm the other tab routes once the current page is idle; the glass bar uses
    // router.push rather than Next Link, so it would otherwise fetch on press.
    const prefetch = () => {
      for (const item of items) router.prefetch(item.href);
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prefetch, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(prefetch, 800);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <div data-glass-skip="" className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <div
        className="section-tab-bar pointer-events-auto w-[274px] max-w-full"
        style={{ "--tab-bar-accent": "var(--lq-accent)" } as CSSProperties}
      >
        <TabBarGlassPatch />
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
            if (!target) return;
            setPending(next === pathValue ? null : { value: next, base: pathValue });
            router.push(target.href, { transitionTypes: ["section-tab"] });
          }}
        />
      </div>
    </div>
  );
}

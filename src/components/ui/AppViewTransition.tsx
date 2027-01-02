"use client";

import { useEffect, type ReactNode } from "react";

// Skip the enter animation on the initial page load; only client-side content
// swaps should fade/rise so first paint feels immediate.
let hydrated = false;

/**
 * Lightweight content enter transition. Native View Transitions snapshot the
 * whole page (including glass canvases and the fixed tab bar), which lags on
 * mobile; a keyed CSS fade/rise keeps the tab bar live and content in sync.
 */
export default function AppViewTransition({
  children,
}: {
  children: ReactNode;
  enter?: unknown;
  exit?: unknown;
  default?: string;
}) {
  const animate = hydrated;
  useEffect(() => {
    hydrated = true;
  }, []);
  return <div className={animate ? "app-vt min-w-0" : "min-w-0"}>{children}</div>;
}

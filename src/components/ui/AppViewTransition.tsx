"use client";

import type { ReactNode } from "react";

/**
 * Lightweight content enter transition. Native View Transitions snapshot the
 * whole page (including glass canvases and the fixed tab bar), which lags on
 * mobile; a keyed CSS fade/rise keeps the tab bar live and the content in sync.
 */
export default function AppViewTransition({
  children,
}: {
  children: ReactNode;
  enter?: unknown;
  exit?: unknown;
  default?: string;
}) {
  return <div className="app-vt min-w-0">{children}</div>;
}

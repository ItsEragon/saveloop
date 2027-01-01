"use client";

import { useSyncExternalStore, ViewTransition, type ReactNode, type ViewTransitionProps } from "react";

const subscribe = () => () => {};
const getSnapshot = () =>
  typeof document !== "undefined" && document.documentElement.dataset.glassLite === "true";
const getServerSnapshot = () => false;

/**
 * App ViewTransition that falls back to a cheap CSS enter transition in Lite
 * mode, avoiding expensive top-layer snapshot captures on low-end Android.
 */
export default function AppViewTransition({
  children,
  ...props
}: ViewTransitionProps & { children: ReactNode }) {
  const lite = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (lite) return <div className="lite-vt min-w-0">{children}</div>;
  return <ViewTransition {...props}>{children}</ViewTransition>;
}

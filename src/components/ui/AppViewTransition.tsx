"use client";

import { useSyncExternalStore, ViewTransition, type ReactNode, type ViewTransitionProps } from "react";

const subscribe = () => () => {};
const getSnapshot = () =>
  typeof document !== "undefined" && document.documentElement.dataset.glassLite === "true";
const getServerSnapshot = () => false;

/**
 * App ViewTransition that becomes a plain fragment in Lite mode, avoiding
 * expensive top-layer snapshot captures on low-end Android devices.
 */
export default function AppViewTransition({
  children,
  ...props
}: ViewTransitionProps & { children: ReactNode }) {
  const lite = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (lite) return <>{children}</>;
  return <ViewTransition {...props}>{children}</ViewTransition>;
}

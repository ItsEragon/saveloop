"use client";

import type { LiquiGlassProps } from "@liqui-design/glass";
import { LiquiGlass } from "@liqui-design/glass";
import { radii } from "@/config/radius";

// iOS-style destructive glass driven by the dynamic systemRed token: bright Apple red
// on the lit side, a deeper stop underneath so the white label keeps WCAG contrast.
const DANGER_TINT = "[--lq-tint:var(--danger-glass-hi)] [--lq-tint-deep:var(--danger-glass-lo)]";

type GlassPillProps = Omit<Partial<LiquiGlassProps>, "tone"> & {
  tone?: "default" | "danger";
};

export default function GlassPill({
  children,
  className = "",
  contentClassName,
  tone = "default",
  ...props
}: GlassPillProps) {
  const danger = tone === "danger";
  return (
    <LiquiGlass
      radius={radii.pill}
      blur={danger ? 2 : 1}
      refraction={danger ? 60 : 52}
      bezel={danger ? 14 : 12}
      frost={danger ? 0.82 : 0.46}
      specular={danger ? 0.92 : 0.84}
      dispersion={0}
      className={`inline-flex max-w-full transition-transform duration-150 ease-[var(--ease-ios)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-jade motion-safe:has-[:active]:scale-[0.97] dark:has-[:focus-visible]:outline-mint ${danger ? DANGER_TINT : ""} ${className}`}
      contentClassName={`flex min-w-0 flex-auto items-center ${
        contentClassName ??
        (danger
          ? "transition-colors hover:bg-black/10 dark:hover:bg-white/10"
          : "transition-colors hover:bg-[color-mix(in_srgb,var(--lq-highlight)_42%,transparent)]")
      }`}
      {...props}
    >
      {children}
    </LiquiGlass>
  );
}

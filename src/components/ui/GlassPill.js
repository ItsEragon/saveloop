"use client";

import { LiquiGlass } from "@liqui-design/glass";

export default function GlassPill({
  children,
  className = "",
  contentClassName = "transition-colors hover:bg-white/25 dark:hover:bg-white/10",
  ...props
}) {
  return (
    <LiquiGlass
      radius={999}
      blur={1}
      refraction={45}
      bezel={12}
      frost={0.55}
      dispersion={0}
      className={`inline-flex max-w-full has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-jade dark:has-[:focus-visible]:outline-mint ${className}`}
      contentClassName={contentClassName}
      {...props}
    >
      {children}
    </LiquiGlass>
  );
}

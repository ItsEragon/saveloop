"use client";

import type { HTMLAttributes, ReactNode } from "react";
import GlassCard, { type GlassCardProps } from "@/components/liquid-glass/glass-card";
import { cn } from "@/lib/utils";

/** Cards are containers, not controls: a click on empty card space must not light the glass. */
const CARD_SURFACE_OPTICS = { pointerLight: false, cursorLight: false };

/** Legacy LiquiGlass tuning props kept so existing call sites compile while cards migrate to GlassCard. */
type LegacyGlassProps = {
  blur?: number;
  refraction?: number;
  bezel?: number;
  frost?: number;
  specular?: number;
  dispersion?: number;
  elevated?: boolean;
  radius?: number;
  glass?: unknown;
  tint?: number;
};

export type AppCardProps = Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> &
  LegacyGlassProps &
  Omit<GlassCardProps, "className" | "children" | "style"> & {
    className?: string;
    contentClassName?: string;
    children?: ReactNode;
  };

export default function AppCard({
  contentClassName = "",
  className = "",
  children,
  blur: _blur,
  refraction: _refraction,
  bezel: _bezel,
  frost: _frost,
  specular: _specular,
  dispersion: _dispersion,
  elevated: _elevated,
  radius: _radius,
  glass: _glass,
  tint: _tint,
  surface,
  adaptive = false,
  optics,
  ...rest
}: AppCardProps) {
  void _blur;
  void _refraction;
  void _bezel;
  void _frost;
  void _specular;
  void _dispersion;
  void _elevated;
  void _radius;
  void _glass;
  void _tint;
  return (
    <GlassCard
      {...rest}
      surface={surface ?? "frosted"}
      adaptive={adaptive}
      optics={{ ...CARD_SURFACE_OPTICS, ...optics }}
      className={cn("relative rounded-surface", className)}
    >
      <div className={contentClassName}>{children}</div>
    </GlassCard>
  );
}

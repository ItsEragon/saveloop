import type { HTMLAttributes, ReactNode } from "react";
import type { GlassCardProps } from "@/components/liquid-glass/glass-card";
import { cn } from "@/lib/utils";

/** Legacy LiquiGlass tuning props kept so existing call sites compile while cards use CSS glass. */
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

/**
 * Static content cards use native CSS frosted glass instead of a WebGL layer:
 * cards are containers, not controls, so skipping the canvas/engine saves a
 * texture and shader draw per card without changing the rest of the glass UI.
 */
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
  surface: _surface,
  adaptive: _adaptive,
  optics: _optics,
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
  void _surface;
  void _adaptive;
  void _optics;
  return (
    <div {...rest} data-glass-host="" className={cn("app-card relative rounded-surface", className)}>
      <div className={contentClassName}>{children}</div>
    </div>
  );
}

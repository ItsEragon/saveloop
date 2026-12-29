"use client";

import { LiquiGlass } from "@liqui-design/glass";
import { radii } from "@/config/radius";

export default function GlassSurface({
  children,
  className = "",
  contentClassName = "",
  radius = radii.surface,
  blur = 2,
  refraction = 70,
  bezel = 18,
  frost = 0.5,
  elevated = false,
  ...props
}) {
  return (
    <LiquiGlass
      radius={radius}
      blur={blur}
      refraction={refraction}
      bezel={bezel}
      frost={frost}
      dispersion={0}
      elevated={elevated}
      className={className}
      contentClassName={contentClassName}
      {...props}
    >
      {children}
    </LiquiGlass>
  );
}

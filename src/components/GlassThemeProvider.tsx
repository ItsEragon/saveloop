"use client";

import type { ReactNode } from "react";
import { LiquiThemeProvider } from "@liqui-design/glass";

const GLASS_THEME = {
  glass: {
    material: "auto" as const,
    profile: "squircle" as const,
    finish: "classic" as const,
    frost: 0.42,
    specular: 0.86,
    saturation: 1.65,
    dispersion: 0,
    refractionScale: 1.12,
    bezelScale: 1.05,
    blurScale: 1,
    radiusScale: 1,
  },
};

export default function GlassThemeProvider({ children }: { children: ReactNode }) {
  return (
    <LiquiThemeProvider theme={GLASS_THEME} injectTokens={false}>
      {children}
    </LiquiThemeProvider>
  );
}

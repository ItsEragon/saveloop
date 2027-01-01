"use client";

import { useEffect, type ReactNode } from "react";
import { LiquiThemeProvider } from "@liqui-design/glass";
import {
  clampGlassTint,
  GLASS_TINT_DEFAULT,
  GLASS_TINT_KEY,
  GLASS_TINT_STOPS,
  THEME_KEY,
  tintCss,
} from "@/lib/glassAppearance";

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

function applyStoredTint(dark: boolean) {
  let value = GLASS_TINT_DEFAULT;
  try {
    const raw = window.localStorage.getItem(GLASS_TINT_KEY);
    if (raw !== null) value = clampGlassTint(Number(raw));
  } catch {
    // Private mode: keep the default tint.
  }
  const root = document.documentElement;
  root.style.setProperty(
    "--lq-tint",
    tintCss(dark ? GLASS_TINT_STOPS.darkTint : GLASS_TINT_STOPS.lightTint, value),
  );
  root.style.setProperty(
    "--lq-tint-deep",
    tintCss(dark ? GLASS_TINT_STOPS.darkDeep : GLASS_TINT_STOPS.lightDeep, value),
  );
}

export default function GlassThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(THEME_KEY);
      } catch {
        // Private mode: follow the system theme.
      }
      if (stored !== "light" && stored !== "dark") {
        const dark = query.matches;
        root.dataset.theme = dark ? "dark" : "light";
        root.style.colorScheme = dark ? "dark" : "light";
      }
      applyStoredTint(root.dataset.theme === "dark");
    };
    syncTheme();
    query.addEventListener("change", syncTheme);
    const observer = new MutationObserver(() => applyStoredTint(root.dataset.theme === "dark"));
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      query.removeEventListener("change", syncTheme);
      observer.disconnect();
    };
  }, []);

  return (
    <LiquiThemeProvider theme={GLASS_THEME} injectTokens={false}>
      {children}
    </LiquiThemeProvider>
  );
}

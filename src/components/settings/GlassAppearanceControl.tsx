"use client";

import { useEffect, useState } from "react";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@/components/ui/liqui/slider";
import { Switch, SwitchLabel } from "@/components/ui/liqui/switch";
import {
  clampGlassTint,
  GLASS_SOLID_KEY,
  GLASS_TINT_DEFAULT,
  GLASS_TINT_KEY,
  GLASS_TINT_MAX,
  GLASS_TINT_MIN,
  GLASS_TINT_STOPS,
  tintCss,
  toneLabel,
} from "@/lib/glassAppearance";

function applyTint(value: number) {
  const root = document.documentElement;
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  root.style.setProperty("--lq-tint", tintCss(dark ? GLASS_TINT_STOPS.darkTint : GLASS_TINT_STOPS.lightTint, value));
  root.style.setProperty("--lq-tint-deep", tintCss(dark ? GLASS_TINT_STOPS.darkDeep : GLASS_TINT_STOPS.lightDeep, value));
}

function applySolid(value: boolean) {
  const root = document.documentElement;
  if (value) root.dataset.glassSolid = "true";
  else delete root.dataset.glassSolid;
}

export default function GlassAppearanceControl() {
  const [tint, setTint] = useState(GLASS_TINT_DEFAULT);
  const [solid, setSolid] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let storedTint = GLASS_TINT_DEFAULT;
      let storedSolid = false;
      try {
        const raw = window.localStorage.getItem(GLASS_TINT_KEY);
        if (raw !== null) storedTint = clampGlassTint(Number(raw));
        storedSolid = window.localStorage.getItem(GLASS_SOLID_KEY) === "1";
      } catch {
        // Private mode: settings still work for this session.
      }
      applyTint(storedTint);
      applySolid(storedSolid);
      setTint(storedTint);
      setSolid(storedSolid);
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return undefined;
    const onChange = () => applyTint(tint);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [ready, tint]);

  function handleTintChange(next: number) {
    const value = clampGlassTint(Number(next));
    setTint(value);
    applyTint(value);
    try {
      window.localStorage.setItem(GLASS_TINT_KEY, String(value));
    } catch {
      // Ignore storage failure.
    }
  }

  function handleSolidChange(next: boolean) {
    setSolid(next);
    applySolid(next);
    try {
      window.localStorage.setItem(GLASS_SOLID_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage failure.
    }
  }

  return (
    <div className="mt-5 max-w-xl space-y-5">
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[13px] font-medium text-[var(--lq-text)]">Glass clarity</span>
          <span className="text-xs font-medium text-muted dark:text-muted-dark">
            {toneLabel(tint)}
          </span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-muted dark:text-muted-dark">
          Slide toward Clear to see more of the backdrop, or Tinted for stronger contrast.
        </p>
        <Slider
          value={tint}
          onValueChange={(next) => handleTintChange(Array.isArray(next) ? next[0] : next)}
          min={GLASS_TINT_MIN}
          max={GLASS_TINT_MAX}
          step={1}
          className="mt-3"
        >
          <SliderControl>
            <SliderTrack>
              <SliderThumb aria-label="Glass clarity" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
      <div className="border-t border-deep-teal/10 pt-4 dark:border-white/10">
        <SwitchLabel>
          <span>
            Solid surfaces
            <span className="mt-0.5 block text-sm font-normal text-muted dark:text-muted-dark">
              Turn off transparency, blur and refraction for maximum contrast.
            </span>
          </span>
          <Switch
            checked={solid}
            onCheckedChange={(checked) => handleSolidChange(Boolean(checked))}
            aria-label="Solid surfaces"
          />
        </SwitchLabel>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@/components/ui/liqui/slider";
import { Switch, SwitchLabel } from "@/components/ui/liqui/switch";

const TINT_KEY = "saveloop.glassTint";
const SOLID_KEY = "saveloop.glassSolid";
const DEFAULT_TINT = 50;

type Rgb = readonly [number, number, number];
interface Rgba {
  rgb: Rgb;
  alpha: number;
}

const LIGHT_TINT: [Rgba, Rgba, Rgba] = [
  { rgb: [255, 255, 255], alpha: 0.5 },
  { rgb: [255, 255, 255], alpha: 0.9 },
  { rgb: [255, 255, 255], alpha: 1 },
];
const LIGHT_DEEP: [Rgba, Rgba, Rgba] = [
  { rgb: [255, 255, 255], alpha: 0.18 },
  { rgb: [255, 255, 255], alpha: 0.6 },
  { rgb: [242, 249, 245], alpha: 0.86 },
];
const DARK_TINT: [Rgba, Rgba, Rgba] = [
  { rgb: [66, 120, 112], alpha: 0.14 },
  { rgb: [80, 150, 140], alpha: 0.34 },
  { rgb: [34, 86, 78], alpha: 0.68 },
];
const DARK_DEEP: [Rgba, Rgba, Rgba] = [
  { rgb: [8, 32, 36], alpha: 0.22 },
  { rgb: [8, 32, 36], alpha: 0.55 },
  { rgb: [5, 18, 20], alpha: 0.88 },
];

function mix(stops: [Rgba, Rgba, Rgba], value: number): string {
  const t = Math.min(100, Math.max(0, value)) / 100;
  const [a, b, factor] = t <= 0.5 ? [stops[0], stops[1], t * 2] : [stops[1], stops[2], (t - 0.5) * 2];
  const rgb = a.rgb.map((channel, index) => Math.round(channel + (b.rgb[index] - channel) * factor));
  const alpha = a.alpha + (b.alpha - a.alpha) * factor;
  return `rgba(${rgb.join(", ")}, ${alpha.toFixed(3)})`;
}

function applyTint(value: number) {
  const root = document.documentElement;
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  root.style.setProperty("--lq-tint", mix(dark ? DARK_TINT : LIGHT_TINT, value));
  root.style.setProperty("--lq-tint-deep", mix(dark ? DARK_DEEP : LIGHT_DEEP, value));
}

function applySolid(value: boolean) {
  const root = document.documentElement;
  if (value) root.dataset.glassSolid = "true";
  else delete root.dataset.glassSolid;
}

function toneLabel(value: number) {
  if (value < 34) return "Clear";
  if (value < 67) return "Regular";
  return "Tinted";
}

export default function GlassAppearanceControl() {
  const [tint, setTint] = useState(DEFAULT_TINT);
  const [solid, setSolid] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let storedTint = DEFAULT_TINT;
      let storedSolid = false;
      try {
        const raw = window.localStorage.getItem(TINT_KEY);
        if (raw !== null) {
          const parsed = Number(raw);
          if (Number.isFinite(parsed)) storedTint = Math.min(100, Math.max(0, parsed));
        }
        storedSolid = window.localStorage.getItem(SOLID_KEY) === "1";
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
    const value = Math.min(100, Math.max(0, Number(next) || 0));
    setTint(value);
    applyTint(value);
    try {
      window.localStorage.setItem(TINT_KEY, String(value));
    } catch {
      // Ignore storage failure.
    }
  }

  function handleSolidChange(next: boolean) {
    setSolid(next);
    applySolid(next);
    try {
      window.localStorage.setItem(SOLID_KEY, next ? "1" : "0");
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
          min={0}
          max={100}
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
